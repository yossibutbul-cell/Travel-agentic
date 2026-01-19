import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  getCountFromServer,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { TourStartDoc, TourTier } from "./types";

const TOUR_STARTS_COLLECTION = "tourStarts";

// Convert Firestore timestamp to Date
function toDate(timestamp: Timestamp | Date | null): Date | null {
  if (!timestamp) return null;
  if (timestamp instanceof Timestamp) return timestamp.toDate();
  return timestamp;
}

// Get tour start by ID
export async function getTourStartById(startId: string): Promise<TourStartDoc | null> {
  const docRef = doc(db, TOUR_STARTS_COLLECTION, startId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  return {
    id: docSnap.id,
    tourId: data.tourId,
    userId: data.userId,
    tier: data.tier as TourTier,
    priceAtStart: data.priceAtStart || null,
    startedAt: toDate(data.startedAt) || new Date(),
    completedAt: toDate(data.completedAt),
    lastStopIndex: data.lastStopIndex || 0,
  };
}

// Get user's tour starts
export async function getUserTourStarts(userId: string): Promise<TourStartDoc[]> {
  const q = query(
    collection(db, TOUR_STARTS_COLLECTION),
    where("userId", "==", userId),
    orderBy("startedAt", "desc")
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      tourId: data.tourId,
      userId: data.userId,
      tier: data.tier as TourTier,
      priceAtStart: data.priceAtStart || null,
      startedAt: toDate(data.startedAt) || new Date(),
      completedAt: toDate(data.completedAt),
      lastStopIndex: data.lastStopIndex || 0,
    };
  });
}

// Get user's latest start for a tour
export async function getUserLatestTourStart(
  userId: string,
  tourId: string
): Promise<TourStartDoc | null> {
  const q = query(
    collection(db, TOUR_STARTS_COLLECTION),
    where("userId", "==", userId),
    where("tourId", "==", tourId),
    orderBy("startedAt", "desc")
  );

  const querySnapshot = await getDocs(q);
  if (querySnapshot.empty) return null;

  const docSnap = querySnapshot.docs[0];
  const data = docSnap.data();
  return {
    id: docSnap.id,
    tourId: data.tourId,
    userId: data.userId,
    tier: data.tier as TourTier,
    priceAtStart: data.priceAtStart || null,
    startedAt: toDate(data.startedAt) || new Date(),
    completedAt: toDate(data.completedAt),
    lastStopIndex: data.lastStopIndex || 0,
  };
}

// Start a tour
export async function startTour(
  userId: string,
  tourId: string,
  tier: TourTier,
  priceAtStart: number | null
): Promise<TourStartDoc> {
  const startRef = doc(collection(db, TOUR_STARTS_COLLECTION));

  const startData = {
    tourId,
    userId,
    tier,
    priceAtStart,
    startedAt: serverTimestamp(),
    completedAt: null,
    lastStopIndex: 0,
  };

  await setDoc(startRef, startData);

  return {
    id: startRef.id,
    tourId,
    userId,
    tier,
    priceAtStart,
    startedAt: new Date(),
    completedAt: null,
    lastStopIndex: 0,
  };
}

// Update tour progress
export async function updateTourProgress(
  startId: string,
  lastStopIndex: number
): Promise<void> {
  const startRef = doc(db, TOUR_STARTS_COLLECTION, startId);
  await updateDoc(startRef, { lastStopIndex });
}

// Complete a tour
export async function completeTour(startId: string): Promise<void> {
  const startRef = doc(db, TOUR_STARTS_COLLECTION, startId);
  await updateDoc(startRef, {
    completedAt: serverTimestamp(),
  });
}

// Get tour stats
export async function getTourStats(tourId: string): Promise<{
  totalStarts: number;
  freeStarts: number;
  paidStarts: number;
  completions: number;
}> {
  const startsQuery = query(
    collection(db, TOUR_STARTS_COLLECTION),
    where("tourId", "==", tourId)
  );

  const querySnapshot = await getDocs(startsQuery);

  let freeStarts = 0;
  let paidStarts = 0;
  let completions = 0;

  querySnapshot.docs.forEach((doc) => {
    const data = doc.data();
    if (data.tier === "FREE") {
      freeStarts++;
    } else {
      paidStarts++;
    }
    if (data.completedAt) {
      completions++;
    }
  });

  return {
    totalStarts: freeStarts + paidStarts,
    freeStarts,
    paidStarts,
    completions,
  };
}

// Get agent analytics
export async function getAgentTourStarts(tourIds: string[]): Promise<TourStartDoc[]> {
  if (tourIds.length === 0) return [];

  // Firestore 'in' query is limited to 30 items
  const chunks: string[][] = [];
  for (let i = 0; i < tourIds.length; i += 30) {
    chunks.push(tourIds.slice(i, i + 30));
  }

  const results: TourStartDoc[] = [];

  for (const chunk of chunks) {
    const q = query(
      collection(db, TOUR_STARTS_COLLECTION),
      where("tourId", "in", chunk)
    );

    const querySnapshot = await getDocs(q);
    querySnapshot.docs.forEach((docSnap) => {
      const data = docSnap.data();
      results.push({
        id: docSnap.id,
        tourId: data.tourId,
        userId: data.userId,
        tier: data.tier as TourTier,
        priceAtStart: data.priceAtStart || null,
        startedAt: toDate(data.startedAt) || new Date(),
        completedAt: toDate(data.completedAt),
        lastStopIndex: data.lastStopIndex || 0,
      });
    });
  }

  return results;
}
