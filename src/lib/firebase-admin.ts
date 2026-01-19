import { initializeApp, getApps, cert, App } from "firebase-admin/app";
import { getAuth, Auth } from "firebase-admin/auth";
import { getFirestore, Firestore } from "firebase-admin/firestore";

let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminDb: Firestore | null = null;

// Only initialize if we have the required credentials
const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY;

if (projectId && clientEmail && privateKey) {
  const firebaseAdminConfig = {
    credential: cert({
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
    }),
  };

  // Initialize Firebase Admin
  adminApp =
    getApps().length === 0 ? initializeApp(firebaseAdminConfig) : getApps()[0];
  adminAuth = getAuth(adminApp);
  adminDb = getFirestore(adminApp);
}

// Export a function to get auth (throws if not initialized)
function getAdminAuth(): Auth {
  if (!adminAuth) {
    throw new Error(
      "Firebase Admin is not initialized. Please check your environment variables: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY"
    );
  }
  return adminAuth;
}

// Export a function to get Firestore (throws if not initialized)
export function getAdminDb(): Firestore {
  if (!adminDb) {
    throw new Error(
      "Firebase Admin Firestore is not initialized. Please check your environment variables."
    );
  }
  return adminDb;
}

// Verify Firebase ID token
export async function verifyIdToken(token: string) {
  try {
    const auth = getAdminAuth();
    const decodedToken = await auth.verifyIdToken(token);
    return { uid: decodedToken.uid, email: decodedToken.email, error: null };
  } catch (error) {
    return { uid: null, email: null, error: error as Error };
  }
}

// Get user by UID
export async function getFirebaseUser(uid: string) {
  try {
    const auth = getAdminAuth();
    const userRecord = await auth.getUser(uid);
    return { user: userRecord, error: null };
  } catch (error) {
    return { user: null, error: error as Error };
  }
}

// Export for cases where direct access is needed
export { adminAuth, adminDb };
