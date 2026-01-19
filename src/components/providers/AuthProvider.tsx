"use client";

import { ReactNode } from "react";
import { FirebaseAuthProvider } from "./FirebaseAuthProvider";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  return <FirebaseAuthProvider>{children}</FirebaseAuthProvider>;
}

// Re-export useAuth hook for convenience
export { useAuth } from "./FirebaseAuthProvider";
export type { AuthUser } from "./FirebaseAuthProvider";
