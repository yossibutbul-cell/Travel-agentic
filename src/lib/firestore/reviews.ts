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
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ReviewDoc } from "./types";

const REVIEWS_COLLECTION = "reviews";

// Convert Firestore timestamp to Date
function toDate(timestamp: Timestamp | Date | null): Date | null {
  if (!timestamp) return null;
  if (timestamp instanceof Timestamp) return timestamp.toDate();
  return timestamp;
}

// Get review by ID
export async function getReviewById(reviewId: string): Promise<ReviewDoc | null> {
  const docRef = doc(db, REVIEWS_COLLECTION, reviewId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) return null;

  const data = docSnap.data();
  return {
    id: docSnap.id,
    tourId: data.tourId,
    userId: data.userId,
    rating: data.rating,
    comment: data.comment || null,
    createdAt: toDate(data.createdAt) || new Date(),
    updatedAt: toDate(data.updatedAt) || new Date(),
  };
}

// Get reviews for a tour
export async function getTourReviews(
  tourId: string,
  limitCount?: number
): Promise<ReviewDoc[]> {
  let q = query(
    collection(db, REVIEWS_COLLECTION),
    where("tourId", "==", tourId),
    orderBy("createdAt", "desc")
  );

  if (limitCount) {
    q = query(q, limit(limitCount));
  }

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      tourId: data.tourId,
      userId: data.userId,
      rating: data.rating,
      comment: data.comment || null,
      createdAt: toDate(data.createdAt) || new Date(),
      updatedAt: toDate(data.updatedAt) || new Date(),
    };
  });
}

// Get user's review for a tour
export async function getUserTourReview(
  userId: string,
  tourId: string
): Promise<ReviewDoc | null> {
  const q = query(
    collection(db, REVIEWS_COLLECTION),
    where("userId", "==", userId),
    where("tourId", "==", tourId)
  );

  const querySnapshot = await getDocs(q);
  if (querySnapshot.empty) return null;

  const docSnap = querySnapshot.docs[0];
  const data = docSnap.data();
  return {
    id: docSnap.id,
    tourId: data.tourId,
    userId: data.userId,
    rating: data.rating,
    comment: data.comment || null,
    createdAt: toDate(data.createdAt) || new Date(),
    updatedAt: toDate(data.updatedAt) || new Date(),
  };
}

// Create review
export async function createReview(
  userId: string,
  tourId: string,
  rating: number,
  comment?: string | null
): Promise<ReviewDoc> {
  const reviewRef = doc(collection(db, REVIEWS_COLLECTION));

  const reviewData = {
    tourId,
    userId,
    rating,
    comment: comment || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(reviewRef, reviewData);

  return {
    id: reviewRef.id,
    tourId,
    userId,
    rating,
    comment: comment || null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// Update review
export async function updateReview(
  reviewId: string,
  data: { rating?: number; comment?: string | null }
): Promise<void> {
  const reviewRef = doc(db, REVIEWS_COLLECTION, reviewId);
  await updateDoc(reviewRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

// Delete review
export async function deleteReview(reviewId: string): Promise<void> {
  await deleteDoc(doc(db, REVIEWS_COLLECTION, reviewId));
}

// Get average rating for a tour
export async function getTourAverageRating(tourId: string): Promise<number | null> {
  const reviews = await getTourReviews(tourId);
  if (reviews.length === 0) return null;

  const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
  return totalRating / reviews.length;
}

// Get reviews by agent's tours
export async function getAgentTourReviews(tourIds: string[]): Promise<ReviewDoc[]> {
  if (tourIds.length === 0) return [];

  // Firestore 'in' query is limited to 30 items
  const chunks: string[][] = [];
  for (let i = 0; i < tourIds.length; i += 30) {
    chunks.push(tourIds.slice(i, i + 30));
  }

  const results: ReviewDoc[] = [];

  for (const chunk of chunks) {
    const q = query(
      collection(db, REVIEWS_COLLECTION),
      where("tourId", "in", chunk),
      orderBy("createdAt", "desc")
    );

    const querySnapshot = await getDocs(q);
    querySnapshot.docs.forEach((docSnap) => {
      const data = docSnap.data();
      results.push({
        id: docSnap.id,
        tourId: data.tourId,
        userId: data.userId,
        rating: data.rating,
        comment: data.comment || null,
        createdAt: toDate(data.createdAt) || new Date(),
        updatedAt: toDate(data.updatedAt) || new Date(),
      });
    });
  }

  return results;
}
