import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { UserDoc, UserRole, AgentDoc, UserWithAgent } from "./types";

const USERS_COLLECTION = "users";
const AGENTS_COLLECTION = "agents";

// Convert Firestore timestamp to Date
function toDate(timestamp: Timestamp | Date | null): Date | null {
  if (!timestamp) return null;
  if (timestamp instanceof Timestamp) return timestamp.toDate();
  return timestamp;
}

// Get user by ID
export async function getUserById(userId: string): Promise<UserDoc | null> {
  const docRef = doc(db, USERS_COLLECTION, userId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  return {
    id: docSnap.id,
    email: data.email,
    name: data.name,
    image: data.image || null,
    role: data.role as UserRole,
    createdAt: toDate(data.createdAt) || new Date(),
    updatedAt: toDate(data.updatedAt) || new Date(),
  };
}

// Get user by email
export async function getUserByEmail(email: string): Promise<UserDoc | null> {
  const q = query(collection(db, USERS_COLLECTION), where("email", "==", email));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) return null;

  const docSnap = querySnapshot.docs[0];
  const data = docSnap.data();
  return {
    id: docSnap.id,
    email: data.email,
    name: data.name,
    image: data.image || null,
    role: data.role as UserRole,
    createdAt: toDate(data.createdAt) || new Date(),
    updatedAt: toDate(data.updatedAt) || new Date(),
  };
}

// Create user
export async function createUser(
  userId: string,
  data: {
    email: string;
    name: string;
    image?: string | null;
    role?: UserRole;
  }
): Promise<UserDoc> {
  const userRef = doc(db, USERS_COLLECTION, userId);

  const userData = {
    email: data.email,
    name: data.name,
    image: data.image || null,
    role: data.role || "USER",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(userRef, userData);

  return {
    id: userId,
    email: data.email,
    name: data.name,
    image: data.image || null,
    role: data.role || "USER",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// Update user
export async function updateUser(
  userId: string,
  data: Partial<Omit<UserDoc, "id" | "createdAt" | "updatedAt">>
): Promise<void> {
  const userRef = doc(db, USERS_COLLECTION, userId);
  await updateDoc(userRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

// Get user with agent profile
export async function getUserWithAgent(userId: string): Promise<UserWithAgent | null> {
  const user = await getUserById(userId);
  if (!user) return null;

  // Get agent profile if user is an agent
  let agent: AgentDoc | null = null;
  if (user.role === "AGENT") {
    const q = query(collection(db, AGENTS_COLLECTION), where("userId", "==", userId));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      const agentDoc = querySnapshot.docs[0];
      const agentData = agentDoc.data();
      agent = {
        id: agentDoc.id,
        userId: agentData.userId,
        bio: agentData.bio || null,
        website: agentData.website || null,
        instagram: agentData.instagram || null,
        youtube: agentData.youtube || null,
        verified: agentData.verified || false,
        createdAt: toDate(agentData.createdAt) || new Date(),
        updatedAt: toDate(agentData.updatedAt) || new Date(),
      };
    }
  }

  return { ...user, agent };
}

// Create agent profile
export async function createAgent(
  userId: string,
  data: {
    bio?: string | null;
    website?: string | null;
    instagram?: string | null;
    youtube?: string | null;
  }
): Promise<AgentDoc> {
  const agentRef = doc(collection(db, AGENTS_COLLECTION));

  const agentData = {
    userId,
    bio: data.bio || null,
    website: data.website || null,
    instagram: data.instagram || null,
    youtube: data.youtube || null,
    verified: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(agentRef, agentData);

  // Update user role to AGENT
  await updateUser(userId, { role: "AGENT" });

  return {
    id: agentRef.id,
    userId,
    bio: data.bio || null,
    website: data.website || null,
    instagram: data.instagram || null,
    youtube: data.youtube || null,
    verified: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// Get agent by user ID
export async function getAgentByUserId(userId: string): Promise<AgentDoc | null> {
  const q = query(collection(db, AGENTS_COLLECTION), where("userId", "==", userId));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) return null;

  const docSnap = querySnapshot.docs[0];
  const data = docSnap.data();
  return {
    id: docSnap.id,
    userId: data.userId,
    bio: data.bio || null,
    website: data.website || null,
    instagram: data.instagram || null,
    youtube: data.youtube || null,
    verified: data.verified || false,
    createdAt: toDate(data.createdAt) || new Date(),
    updatedAt: toDate(data.updatedAt) || new Date(),
  };
}

// Get agent by ID
export async function getAgentById(agentId: string): Promise<AgentDoc | null> {
  const docRef = doc(db, AGENTS_COLLECTION, agentId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  return {
    id: docSnap.id,
    userId: data.userId,
    bio: data.bio || null,
    website: data.website || null,
    instagram: data.instagram || null,
    youtube: data.youtube || null,
    verified: data.verified || false,
    createdAt: toDate(data.createdAt) || new Date(),
    updatedAt: toDate(data.updatedAt) || new Date(),
  };
}
