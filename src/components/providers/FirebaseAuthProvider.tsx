"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { auth, onAuthStateChanged, User } from "@/lib/firebase";
import { UserRole } from "@/lib/firestore/types";

export interface AuthUser {
  id: string;
  email: string | null;
  name: string | null;
  image: string | null;
  role: UserRole;
  agentId: string | null;
}

interface AuthContextType {
  user: AuthUser | null;
  firebaseUser: User | null;
  loading: boolean;
  isAgent: boolean;
  getIdToken: () => Promise<string | null>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  firebaseUser: null,
  loading: true,
  isAgent: false,
  getIdToken: async () => null,
  refreshUser: async () => {},
});

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const syncUser = async (fbUser: User) => {
    try {
      const token = await fbUser.getIdToken();
      const response = await fetch("/api/auth/firebase-sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          uid: fbUser.uid,
          email: fbUser.email,
          name: fbUser.displayName,
          image: fbUser.photoURL,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      }
    } catch (error) {
      console.error("Error syncing user:", error);
    }
  };

  useEffect(() => {
    // Only run on client side when auth is available
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (fbUser) {
        await syncUser(fbUser);
      } else {
        setUser(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const getIdToken = async () => {
    if (firebaseUser) {
      return await firebaseUser.getIdToken();
    }
    return null;
  };

  const refreshUser = async () => {
    if (firebaseUser) {
      await syncUser(firebaseUser);
    }
  };

  const isAgent = user?.role === UserRole.AGENT || user?.role === UserRole.ADMIN;

  return (
    <AuthContext.Provider value={{ user, firebaseUser, loading, isAgent, getIdToken, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
