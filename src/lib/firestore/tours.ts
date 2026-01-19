import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
  Timestamp,
  QueryConstraint,
  getCountFromServer,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  TourDoc,
  TourStopDoc,
  TourStatus,
  TourCategory,
  Difficulty,
  TourWithStops,
  TourWithStats,
} from "./types";
import { getAgentById } from "./users";

const TOURS_COLLECTION = "tours";
const STOPS_SUBCOLLECTION = "stops";
const TOUR_STARTS_COLLECTION = "tourStarts";
const REVIEWS_COLLECTION = "reviews";

// Convert Firestore timestamp to Date
function toDate(timestamp: Timestamp | Date | null): Date | null {
  if (!timestamp) return null;
  if (timestamp instanceof Timestamp) return timestamp.toDate();
  return timestamp;
}

// ============ TOURS ============

// Get tour by ID
export async function getTourById(tourId: string): Promise<TourDoc | null> {
  const docRef = doc(db, TOURS_COLLECTION, tourId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  return {
    id: docSnap.id,
    agentId: data.agentId,
    title: data.title,
    description: data.description,
    coverImage: data.coverImage,
    category: data.category as TourCategory,
    difficulty: data.difficulty as Difficulty,
    language: data.language,
    city: data.city,
    country: data.country,
    estimatedMinutes: data.estimatedMinutes,
    distanceMeters: data.distanceMeters || null,
    paidPrice: data.paidPrice,
    status: data.status as TourStatus,
    publishedAt: toDate(data.publishedAt),
    createdAt: toDate(data.createdAt) || new Date(),
    updatedAt: toDate(data.updatedAt) || new Date(),
  };
}

// Get tour with stops
export async function getTourWithStops(tourId: string): Promise<TourWithStops | null> {
  const tour = await getTourById(tourId);
  if (!tour) return null;

  const stops = await getTourStops(tourId);
  return { ...tour, stops };
}

// Get tours by agent
export async function getToursByAgent(agentId: string): Promise<TourDoc[]> {
  const q = query(
    collection(db, TOURS_COLLECTION),
    where("agentId", "==", agentId),
    orderBy("updatedAt", "desc")
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      agentId: data.agentId,
      title: data.title,
      description: data.description,
      coverImage: data.coverImage,
      category: data.category as TourCategory,
      difficulty: data.difficulty as Difficulty,
      language: data.language,
      city: data.city,
      country: data.country,
      estimatedMinutes: data.estimatedMinutes,
      distanceMeters: data.distanceMeters || null,
      paidPrice: data.paidPrice,
      status: data.status as TourStatus,
      publishedAt: toDate(data.publishedAt),
      createdAt: toDate(data.createdAt) || new Date(),
      updatedAt: toDate(data.updatedAt) || new Date(),
    };
  });
}

// Get published tours with filters
export async function getPublishedTours(filters: {
  search?: string;
  city?: string;
  country?: string;
  category?: TourCategory;
  difficulty?: Difficulty;
  freeOnly?: boolean;
  sortBy?: "newest" | "popular" | "price_low" | "price_high";
  pageSize?: number;
  lastDoc?: TourDoc;
}): Promise<{ tours: TourWithStats[]; hasMore: boolean }> {
  const constraints: QueryConstraint[] = [
    where("status", "==", "PUBLISHED"),
  ];

  if (filters.city) {
    constraints.push(where("city", "==", filters.city));
  }

  if (filters.country) {
    constraints.push(where("country", "==", filters.country));
  }

  if (filters.category) {
    constraints.push(where("category", "==", filters.category));
  }

  if (filters.difficulty) {
    constraints.push(where("difficulty", "==", filters.difficulty));
  }

  if (filters.freeOnly) {
    constraints.push(where("paidPrice", "==", 0));
  }

  // Add sorting
  switch (filters.sortBy) {
    case "price_low":
      constraints.push(orderBy("paidPrice", "asc"));
      break;
    case "price_high":
      constraints.push(orderBy("paidPrice", "desc"));
      break;
    case "newest":
    default:
      constraints.push(orderBy("publishedAt", "desc"));
  }

  const pageSize = filters.pageSize || 12;
  constraints.push(limit(pageSize + 1));

  if (filters.lastDoc) {
    constraints.push(startAfter(filters.lastDoc.publishedAt));
  }

  const q = query(collection(db, TOURS_COLLECTION), ...constraints);
  const querySnapshot = await getDocs(q);

  const hasMore = querySnapshot.docs.length > pageSize;
  const docs = hasMore ? querySnapshot.docs.slice(0, -1) : querySnapshot.docs;

  const tours: TourWithStats[] = await Promise.all(
    docs.map(async (docSnap) => {
      const data = docSnap.data();
      const tourId = docSnap.id;

      // Get counts
      const stopsSnapshot = await getDocs(
        collection(db, TOURS_COLLECTION, tourId, STOPS_SUBCOLLECTION)
      );
      const startsSnapshot = await getCountFromServer(
        query(collection(db, TOUR_STARTS_COLLECTION), where("tourId", "==", tourId))
      );
      const reviewsSnapshot = await getDocs(
        query(collection(db, REVIEWS_COLLECTION), where("tourId", "==", tourId))
      );

      // Calculate average rating
      let averageRating: number | null = null;
      if (!reviewsSnapshot.empty) {
        const totalRating = reviewsSnapshot.docs.reduce(
          (sum, doc) => sum + doc.data().rating,
          0
        );
        averageRating = totalRating / reviewsSnapshot.docs.length;
      }

      return {
        id: tourId,
        agentId: data.agentId,
        title: data.title,
        description: data.description,
        coverImage: data.coverImage,
        category: data.category as TourCategory,
        difficulty: data.difficulty as Difficulty,
        language: data.language,
        city: data.city,
        country: data.country,
        estimatedMinutes: data.estimatedMinutes,
        distanceMeters: data.distanceMeters || null,
        paidPrice: data.paidPrice,
        status: data.status as TourStatus,
        publishedAt: toDate(data.publishedAt),
        createdAt: toDate(data.createdAt) || new Date(),
        updatedAt: toDate(data.updatedAt) || new Date(),
        stopsCount: stopsSnapshot.size,
        startsCount: startsSnapshot.data().count,
        reviewsCount: reviewsSnapshot.size,
        averageRating,
      };
    })
  );

  return { tours, hasMore };
}

// Create tour
export async function createTour(
  agentId: string,
  data: Omit<TourDoc, "id" | "agentId" | "createdAt" | "updatedAt" | "publishedAt" | "status">
): Promise<TourDoc> {
  const tourRef = doc(collection(db, TOURS_COLLECTION));

  const tourData = {
    agentId,
    title: data.title,
    description: data.description,
    coverImage: data.coverImage,
    category: data.category,
    difficulty: data.difficulty,
    language: data.language,
    city: data.city,
    country: data.country,
    estimatedMinutes: data.estimatedMinutes,
    distanceMeters: data.distanceMeters || null,
    paidPrice: data.paidPrice,
    status: "DRAFT" as TourStatus,
    publishedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(tourRef, tourData);

  return {
    id: tourRef.id,
    ...tourData,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// Update tour
export async function updateTour(
  tourId: string,
  data: Partial<Omit<TourDoc, "id" | "agentId" | "createdAt" | "updatedAt">>
): Promise<void> {
  const tourRef = doc(db, TOURS_COLLECTION, tourId);

  const updateData: Record<string, unknown> = {
    ...data,
    updatedAt: serverTimestamp(),
  };

  // Handle publishing
  if (data.status === "PUBLISHED") {
    updateData.publishedAt = serverTimestamp();
  }

  await updateDoc(tourRef, updateData);
}

// Delete tour
export async function deleteTour(tourId: string): Promise<void> {
  // Delete all stops first
  const stopsSnapshot = await getDocs(
    collection(db, TOURS_COLLECTION, tourId, STOPS_SUBCOLLECTION)
  );

  await Promise.all(stopsSnapshot.docs.map((doc) => deleteDoc(doc.ref)));

  // Delete the tour
  await deleteDoc(doc(db, TOURS_COLLECTION, tourId));
}

// ============ TOUR STOPS ============

// Get tour stops
export async function getTourStops(tourId: string): Promise<TourStopDoc[]> {
  const q = query(
    collection(db, TOURS_COLLECTION, tourId, STOPS_SUBCOLLECTION),
    orderBy("order", "asc")
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      tourId,
      order: data.order,
      latitude: data.latitude,
      longitude: data.longitude,
      title: data.title,
      description: data.description || null,
      audioUrl: data.audioUrl || null,
      audioDuration: data.audioDuration || null,
      photos: data.photos || [],
      videoUrl: data.videoUrl || null,
      tips: data.tips || null,
      estimatedMinutes: data.estimatedMinutes || null,
      triggerRadiusM: data.triggerRadiusM || 30,
      createdAt: toDate(data.createdAt) || new Date(),
      updatedAt: toDate(data.updatedAt) || new Date(),
    };
  });
}

// Create tour stop
export async function createTourStop(
  tourId: string,
  data: Omit<TourStopDoc, "id" | "tourId" | "createdAt" | "updatedAt">
): Promise<TourStopDoc> {
  const stopRef = doc(collection(db, TOURS_COLLECTION, tourId, STOPS_SUBCOLLECTION));

  const stopData = {
    order: data.order,
    latitude: data.latitude,
    longitude: data.longitude,
    title: data.title,
    description: data.description || null,
    audioUrl: data.audioUrl || null,
    audioDuration: data.audioDuration || null,
    photos: data.photos || [],
    videoUrl: data.videoUrl || null,
    tips: data.tips || null,
    estimatedMinutes: data.estimatedMinutes || null,
    triggerRadiusM: data.triggerRadiusM || 30,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(stopRef, stopData);

  return {
    id: stopRef.id,
    tourId,
    ...stopData,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// Update tour stop
export async function updateTourStop(
  tourId: string,
  stopId: string,
  data: Partial<Omit<TourStopDoc, "id" | "tourId" | "createdAt" | "updatedAt">>
): Promise<void> {
  const stopRef = doc(db, TOURS_COLLECTION, tourId, STOPS_SUBCOLLECTION, stopId);
  await updateDoc(stopRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

// Delete tour stop
export async function deleteTourStop(tourId: string, stopId: string): Promise<void> {
  await deleteDoc(doc(db, TOURS_COLLECTION, tourId, STOPS_SUBCOLLECTION, stopId));
}

// Reorder tour stops
export async function reorderTourStops(
  tourId: string,
  stopOrders: { id: string; order: number }[]
): Promise<void> {
  await Promise.all(
    stopOrders.map(({ id, order }) => updateTourStop(tourId, id, { order }))
  );
}
