// Firestore Document Types for Travel Agentic

// Using const objects for enums to allow both type and value usage
export const UserRole = {
  USER: "USER",
  AGENT: "AGENT",
  ADMIN: "ADMIN",
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const TourCategory = {
  HISTORICAL: "HISTORICAL",
  FOOD_DRINK: "FOOD_DRINK",
  ART_CULTURE: "ART_CULTURE",
  NATURE: "NATURE",
  ARCHITECTURE: "ARCHITECTURE",
  NIGHTLIFE: "NIGHTLIFE",
  HIDDEN_GEMS: "HIDDEN_GEMS",
  PHOTOGRAPHY: "PHOTOGRAPHY",
} as const;
export type TourCategory = (typeof TourCategory)[keyof typeof TourCategory];

export const Difficulty = {
  EASY: "EASY",
  MODERATE: "MODERATE",
  CHALLENGING: "CHALLENGING",
} as const;
export type Difficulty = (typeof Difficulty)[keyof typeof Difficulty];

export const TourStatus = {
  DRAFT: "DRAFT",
  PUBLISHED: "PUBLISHED",
  ARCHIVED: "ARCHIVED",
} as const;
export type TourStatus = (typeof TourStatus)[keyof typeof TourStatus];

export const TourTier = {
  FREE: "FREE",
  PAID: "PAID",
} as const;
export type TourTier = (typeof TourTier)[keyof typeof TourTier];

// User document in 'users' collection
export interface UserDoc {
  id: string;
  email: string;
  name: string;
  image: string | null;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

// Agent document in 'agents' collection
export interface AgentDoc {
  id: string;
  userId: string;
  bio: string | null;
  website: string | null;
  instagram: string | null;
  youtube: string | null;
  verified: boolean;
  stripeAccountId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// Tour document in 'tours' collection
export interface TourDoc {
  id: string;
  agentId: string;
  title: string;
  description: string;
  coverImage: string;
  category: TourCategory;
  difficulty: Difficulty;
  language: string;
  city: string;
  country: string;
  estimatedMinutes: number;
  distanceMeters: number | null;
  paidPrice: number;
  status: TourStatus;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// TourStop document in 'tours/{tourId}/stops' subcollection
export interface TourStopDoc {
  id: string;
  tourId: string;
  order: number;
  latitude: number;
  longitude: number;
  title: string;
  description: string | null;
  audioUrl: string | null;
  audioDuration: number | null;
  photos: string[];
  videoUrl: string | null;
  tips: string | null;
  estimatedMinutes: number | null;
  triggerRadiusM: number;
  createdAt: Date;
  updatedAt: Date;
}

// TourStart document in 'tourStarts' collection
export interface TourStartDoc {
  id: string;
  tourId: string;
  userId: string;
  tier: TourTier;
  priceAtStart: number | null;
  startedAt: Date;
  completedAt: Date | null;
  lastStopIndex: number;
}

// Review document in 'reviews' collection
export interface ReviewDoc {
  id: string;
  tourId: string;
  userId: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// SavedTour document in 'savedTours' collection
export interface SavedTourDoc {
  id: string;
  userId: string;
  tourId: string;
  savedAt: Date;
}

// Extended types with relations (for API responses)
export interface UserWithAgent extends UserDoc {
  agent: AgentDoc | null;
}

export interface TourWithStops extends TourDoc {
  stops: TourStopDoc[];
}

export interface TourWithAgent extends TourDoc {
  agent: AgentDoc & { user: UserDoc };
}

export interface TourWithStats extends TourDoc {
  stopsCount: number;
  startsCount: number;
  reviewsCount: number;
  averageRating: number | null;
}
