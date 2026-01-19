import { getAdminDb } from "@/lib/firebase-admin";
import { UserDoc, UserRole, AgentDoc } from "@/lib/firestore/types";
import { FieldValue, Timestamp } from "firebase-admin/firestore";

const USERS_COLLECTION = "users";
const AGENTS_COLLECTION = "agents";

// Convert Firestore timestamp to Date
function toDate(timestamp: Timestamp | Date | null | undefined): Date {
  if (!timestamp) return new Date();
  if (timestamp instanceof Timestamp) return timestamp.toDate();
  return timestamp;
}

// Get user by ID
export async function getUserById(userId: string): Promise<UserDoc | null> {
  const db = getAdminDb();
  const docRef = db.collection(USERS_COLLECTION).doc(userId);
  const docSnap = await docRef.get();

  if (!docSnap.exists) return null;

  const data = docSnap.data()!;
  return {
    id: docSnap.id,
    email: data.email,
    name: data.name,
    image: data.image || null,
    role: data.role as UserRole,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

// Get user by email
export async function getUserByEmail(email: string): Promise<UserDoc | null> {
  const db = getAdminDb();
  const querySnapshot = await db
    .collection(USERS_COLLECTION)
    .where("email", "==", email)
    .limit(1)
    .get();

  if (querySnapshot.empty) return null;

  const docSnap = querySnapshot.docs[0];
  const data = docSnap.data();
  return {
    id: docSnap.id,
    email: data.email,
    name: data.name,
    image: data.image || null,
    role: data.role as UserRole,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

// Create user
export async function createUser(
  userId: string,
  data: {
    email: string;
    name: string;
    image?: string | null;
    role?: UserRole | string;
  }
): Promise<UserDoc> {
  const db = getAdminDb();
  const userRef = db.collection(USERS_COLLECTION).doc(userId);

  const userData = {
    email: data.email,
    name: data.name,
    image: data.image || null,
    role: data.role || "USER",
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  await userRef.set(userData);

  return {
    id: userId,
    email: data.email,
    name: data.name,
    image: data.image || null,
    role: (data.role as UserRole) || UserRole.USER,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// Update user
export async function updateUser(
  userId: string,
  data: Partial<Omit<UserDoc, "id" | "createdAt" | "updatedAt">>
): Promise<void> {
  const db = getAdminDb();
  const userRef = db.collection(USERS_COLLECTION).doc(userId);
  await userRef.update({
    ...data,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

// Get agent by user ID
export async function getAgentByUserId(userId: string): Promise<AgentDoc | null> {
  const db = getAdminDb();
  const querySnapshot = await db
    .collection(AGENTS_COLLECTION)
    .where("userId", "==", userId)
    .limit(1)
    .get();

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
    stripeAccountId: data.stripeAccountId || null,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

// Create agent profile
export async function createAgent(data: {
  userId: string;
  bio?: string | null;
  website?: string | null;
  instagram?: string | null;
  youtube?: string | null;
  verified?: boolean;
  stripeAccountId?: string | null;
}): Promise<AgentDoc> {
  const db = getAdminDb();
  const agentRef = db.collection(AGENTS_COLLECTION).doc();

  const agentData = {
    userId: data.userId,
    bio: data.bio || null,
    website: data.website || null,
    instagram: data.instagram || null,
    youtube: data.youtube || null,
    verified: data.verified || false,
    stripeAccountId: data.stripeAccountId || null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  await agentRef.set(agentData);

  return {
    id: agentRef.id,
    userId: data.userId,
    bio: data.bio || null,
    website: data.website || null,
    instagram: data.instagram || null,
    youtube: data.youtube || null,
    verified: false,
    stripeAccountId: data.stripeAccountId || null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}
