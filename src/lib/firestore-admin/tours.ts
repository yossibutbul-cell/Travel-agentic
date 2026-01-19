// Server-side Firestore functions for tours using Firebase Admin SDK
import { getAdminDb } from "@/lib/firebase-admin";
import {
  TourDoc,
  TourStopDoc,
  TourStatus,
  TourCategory,
  Difficulty,
  TourWithStats,
  AgentDoc,
  UserDoc,
} from "@/lib/firestore/types";
import { FieldValue, Timestamp } from "firebase-admin/firestore";

const TOURS_COLLECTION = "tours";
const STOPS_SUBCOLLECTION = "stops";
const TOUR_STARTS_COLLECTION = "tourStarts";
const REVIEWS_COLLECTION = "reviews";
const AGENTS_COLLECTION = "agents";
const USERS_COLLECTION = "users";

// Convert Firestore timestamp to Date
function toDate(timestamp: Timestamp | Date | null | undefined): Date | null {
  if (!timestamp) return null;
  if (timestamp instanceof Timestamp) return timestamp.toDate();
  return timestamp;
}

// Get tour by ID
export async function getTourById(tourId: string): Promise<TourDoc | null> {
  const db = getAdminDb();
  const docRef = db.collection(TOURS_COLLECTION).doc(tourId);
  const docSnap = await docRef.get();

  if (!docSnap.exists) return null;

  const data = docSnap.data()!;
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

// Get tour stops
export async function getTourStops(tourId: string): Promise<TourStopDoc[]> {
  const db = getAdminDb();
  const stopsRef = db
    .collection(TOURS_COLLECTION)
    .doc(tourId)
    .collection(STOPS_SUBCOLLECTION)
    .orderBy("order", "asc");

  const querySnapshot = await stopsRef.get();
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

// Types for API response
export interface TourWithAgentAndStats extends TourDoc {
  agent: {
    user: {
      name: string;
      image: string | null;
    };
  };
  stopsCount: number;
  averageRating: number | null;
  _count: {
    reviews: number;
  };
}

// Get published tours with filters and pagination
export async function getPublishedTours(filters: {
  search?: string;
  city?: string;
  country?: string;
  category?: TourCategory;
  difficulty?: Difficulty;
  freeOnly?: boolean;
  sortBy?: "newest" | "popular" | "price_low" | "price_high";
  page?: number;
  pageSize?: number;
}): Promise<{
  items: TourWithAgentAndStats[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const db = getAdminDb();
  const page = filters.page || 1;
  const pageSize = filters.pageSize || 12;

  try {
    // Simple query - just get published tours
    // Note: Complex queries with multiple where clauses and orderBy may require composite indexes
    // Create them in Firebase Console as needed
    const baseQuery = db
      .collection(TOURS_COLLECTION)
      .where("status", "==", TourStatus.PUBLISHED);

    // Get all published tours first (we'll filter in memory for now)
    const querySnapshot = await baseQuery.get();

    if (querySnapshot.empty) {
      return {
        items: [],
        total: 0,
        page,
        pageSize,
        totalPages: 1,
      };
    }

    // Convert to array and filter in memory (simpler than requiring indexes)
    let tours = querySnapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        data,
      };
    });

    // Apply filters in memory
    if (filters.city) {
      tours = tours.filter((t) => t.data.city === filters.city);
    }

    if (filters.country) {
      tours = tours.filter((t) => t.data.country === filters.country);
    }

    if (filters.category) {
      tours = tours.filter((t) => t.data.category === filters.category);
    }

    if (filters.difficulty) {
      tours = tours.filter((t) => t.data.difficulty === filters.difficulty);
    }

    if (filters.freeOnly) {
      tours = tours.filter((t) => t.data.paidPrice === 0);
    }

    // Sort in memory
    switch (filters.sortBy) {
      case "price_low":
        tours.sort((a, b) => (a.data.paidPrice || 0) - (b.data.paidPrice || 0));
        break;
      case "price_high":
        tours.sort((a, b) => (b.data.paidPrice || 0) - (a.data.paidPrice || 0));
        break;
      case "newest":
      default:
        tours.sort((a, b) => {
          const aDate = a.data.publishedAt?.toDate?.() || new Date(0);
          const bDate = b.data.publishedAt?.toDate?.() || new Date(0);
          return bDate.getTime() - aDate.getTime();
        });
    }

    const total = tours.length;
    const totalPages = Math.ceil(total / pageSize) || 1;

    // Apply pagination
    const offset = (page - 1) * pageSize;
    const paginatedTours = tours.slice(offset, offset + pageSize);

    // Apply search filter before fetching stats
    let filteredTours = paginatedTours;
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filteredTours = paginatedTours.filter(
        (tour) =>
          tour.data.title.toLowerCase().includes(searchLower) ||
          tour.data.description.toLowerCase().includes(searchLower) ||
          tour.data.city.toLowerCase().includes(searchLower) ||
          tour.data.country.toLowerCase().includes(searchLower)
      );
    }

    // Get all tours with their stats
    const items: TourWithAgentAndStats[] = await Promise.all(
      filteredTours.map(async (tour) => {
        const { id: tourId, data } = tour;

        // Get stops count
        const stopsSnapshot = await db
          .collection(TOURS_COLLECTION)
          .doc(tourId)
          .collection(STOPS_SUBCOLLECTION)
          .count()
          .get();
        const stopsCount = stopsSnapshot.data().count;

        // Get reviews
        const reviewsSnapshot = await db
          .collection(REVIEWS_COLLECTION)
          .where("tourId", "==", tourId)
          .get();

        // Calculate average rating
        let averageRating: number | null = null;
        if (!reviewsSnapshot.empty) {
          const totalRating = reviewsSnapshot.docs.reduce(
            (sum, doc) => sum + doc.data().rating,
            0
          );
          averageRating = totalRating / reviewsSnapshot.docs.length;
        }

        // Get agent info
        const agentDoc = await db.collection(AGENTS_COLLECTION).doc(data.agentId).get();
        const agentData = agentDoc.data();

        let userName = "Unknown";
        let userImage: string | null = null;

        if (agentData?.userId) {
          const userDoc = await db.collection(USERS_COLLECTION).doc(agentData.userId).get();
          const userData = userDoc.data();
          if (userData) {
            userName = userData.name || "Unknown";
            userImage = userData.image || null;
          }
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
          agent: {
            user: {
              name: userName,
              image: userImage,
            },
          },
          stopsCount,
          averageRating,
          _count: {
            reviews: reviewsSnapshot.size,
          },
        };
      })
    );

    return {
      items,
      total,
      page,
      pageSize,
      totalPages,
    };
  } catch (error) {
    console.error("Error fetching published tours:", error);
    // Return empty result on error
    return {
      items: [],
      total: 0,
      page: filters.page || 1,
      pageSize: filters.pageSize || 12,
      totalPages: 1,
    };
  }
}

// Get tours by agent
export async function getToursByAgent(agentId: string): Promise<TourDoc[]> {
  const db = getAdminDb();

  try {
    // Simple query without orderBy to avoid requiring composite index
    const q = db
      .collection(TOURS_COLLECTION)
      .where("agentId", "==", agentId);

    const querySnapshot = await q.get();

    const tours = querySnapshot.docs.map((docSnap) => {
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

    // Sort in memory by updatedAt descending
    tours.sort((a, b) => {
      const aDate = a.updatedAt?.getTime() || 0;
      const bDate = b.updatedAt?.getTime() || 0;
      return bDate - aDate;
    });

    return tours;
  } catch (error) {
    console.error("Error fetching tours by agent:", error);
    return [];
  }
}

// Create tour
export async function createTour(
  agentId: string,
  data: Omit<TourDoc, "id" | "agentId" | "createdAt" | "updatedAt" | "publishedAt" | "status">
): Promise<TourDoc> {
  const db = getAdminDb();
  const tourRef = db.collection(TOURS_COLLECTION).doc();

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
    status: TourStatus.DRAFT,
    publishedAt: null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  await tourRef.set(tourData);

  return {
    id: tourRef.id,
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
    status: TourStatus.DRAFT,
    publishedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// Update tour
export async function updateTour(
  tourId: string,
  data: Partial<Omit<TourDoc, "id" | "agentId" | "createdAt" | "updatedAt">>
): Promise<void> {
  const db = getAdminDb();
  const tourRef = db.collection(TOURS_COLLECTION).doc(tourId);

  const updateData: Record<string, unknown> = {
    ...data,
    updatedAt: FieldValue.serverTimestamp(),
  };

  // Handle publishing
  if (data.status === TourStatus.PUBLISHED) {
    updateData.publishedAt = FieldValue.serverTimestamp();
  }

  await tourRef.update(updateData);
}

// Delete tour
export async function deleteTour(tourId: string): Promise<void> {
  const db = getAdminDb();

  // Delete all stops first
  const stopsSnapshot = await db
    .collection(TOURS_COLLECTION)
    .doc(tourId)
    .collection(STOPS_SUBCOLLECTION)
    .get();

  const batch = db.batch();
  stopsSnapshot.docs.forEach((doc) => batch.delete(doc.ref));

  // Delete the tour
  batch.delete(db.collection(TOURS_COLLECTION).doc(tourId));

  await batch.commit();
}

// ==================== TOUR STOPS ====================

// Get a single stop
export async function getStopById(tourId: string, stopId: string): Promise<TourStopDoc | null> {
  const db = getAdminDb();
  const stopRef = db
    .collection(TOURS_COLLECTION)
    .doc(tourId)
    .collection(STOPS_SUBCOLLECTION)
    .doc(stopId);

  const docSnap = await stopRef.get();
  if (!docSnap.exists) return null;

  const data = docSnap.data()!;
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
}

// Create tour stop
export async function createTourStop(
  tourId: string,
  data: Omit<TourStopDoc, "id" | "tourId" | "createdAt" | "updatedAt">
): Promise<TourStopDoc> {
  const db = getAdminDb();
  const stopRef = db
    .collection(TOURS_COLLECTION)
    .doc(tourId)
    .collection(STOPS_SUBCOLLECTION)
    .doc();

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
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  await stopRef.set(stopData);

  return {
    id: stopRef.id,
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
  const db = getAdminDb();
  const stopRef = db
    .collection(TOURS_COLLECTION)
    .doc(tourId)
    .collection(STOPS_SUBCOLLECTION)
    .doc(stopId);

  await stopRef.update({
    ...data,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

// Delete tour stop
export async function deleteTourStop(tourId: string, stopId: string): Promise<void> {
  const db = getAdminDb();
  await db
    .collection(TOURS_COLLECTION)
    .doc(tourId)
    .collection(STOPS_SUBCOLLECTION)
    .doc(stopId)
    .delete();
}
