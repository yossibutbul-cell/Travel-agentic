import {
  UserDoc,
  AgentDoc,
  TourDoc,
  TourStopDoc,
  TourStartDoc,
  ReviewDoc,
  TourCategory,
  Difficulty,
  TourStatus,
  TourTier,
  UserRole,
} from "@/lib/firestore/types";

// Re-export enums from Firestore types (both as values and types)
export { TourCategory, Difficulty, TourStatus, TourTier, UserRole };

// Re-export base document types
export type User = UserDoc;
export type Agent = AgentDoc;
export type Tour = TourDoc;
export type TourStop = TourStopDoc;
export type TourStart = TourStartDoc;
export type Review = ReviewDoc;

// ==================== USER TYPES ====================

export type UserWithAgent = UserDoc & {
  agent: AgentDoc | null;
};

export type SafeUser = Omit<UserDoc, "passwordHash">;

// ==================== AGENT TYPES ====================

export type AgentWithUser = AgentDoc & {
  user: SafeUser;
};

export type AgentWithTours = AgentDoc & {
  user: SafeUser;
  tours: TourDoc[];
};

// ==================== TOUR TYPES ====================

export type TourWithStops = TourDoc & {
  stops: TourStopDoc[];
};

export type TourWithAgent = TourDoc & {
  agent: AgentWithUser;
};

export type TourFull = TourDoc & {
  agent: AgentWithUser;
  stops: TourStopDoc[];
  reviews: (ReviewDoc & { user: SafeUser })[];
  _count: {
    starts: number;
    reviews: number;
    savedBy: number;
  };
};

export type TourPreview = Pick<
  TourDoc,
  | "id"
  | "title"
  | "description"
  | "coverImage"
  | "category"
  | "difficulty"
  | "estimatedMinutes"
  | "distanceMeters"
  | "city"
  | "country"
  | "paidPrice"
  | "status"
> & {
  agent: Pick<AgentWithUser, "id" | "user">;
  _count: {
    stops: number;
    reviews: number;
  };
  averageRating: number | null;
};

// ==================== TOUR STOP TYPES ====================

export type TourStopWithCoords = TourStopDoc & {
  coordinates: {
    lat: number;
    lng: number;
  };
};

// ==================== ANALYTICS TYPES ====================

export type TourAnalytics = {
  tourId: string;
  tourTitle: string;
  freeStarts: number;
  paidStarts: number;
  completions: number;
  revenue: number;
  averageRating: number | null;
};

export type AgentAnalytics = {
  totalTours: number;
  publishedTours: number;
  totalFreeStarts: number;
  totalPaidStarts: number;
  totalRevenue: number;
  tourBreakdown: TourAnalytics[];
};

// ==================== MAP TYPES ====================

export type Coordinates = {
  lat: number;
  lng: number;
};

export type MapBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

export type RoutePoint = {
  id: string;
  order: number;
  coordinates: Coordinates;
  title: string;
  description?: string;
  audioUrl?: string;
  audioDuration?: number;
  photos?: string[];
  videoUrl?: string;
  tips?: string;
  estimatedMinutes?: number;
  triggerRadiusM: number;
};

export type WalkingRoute = {
  coordinates: [number, number][];
  distance: number; // meters
  duration: number; // seconds
};

// ==================== FORM TYPES ====================

export type CreateTourInput = {
  title: string;
  description: string;
  coverImage: string;
  category: TourCategory;
  tags: string[];
  difficulty: Difficulty;
  estimatedMinutes: number;
  language: string;
  city: string;
  country: string;
  paidPrice: number;
};

export type UpdateTourInput = Partial<CreateTourInput> & {
  status?: TourStatus;
};

export type CreateStopInput = {
  order: number;
  latitude: number;
  longitude: number;
  title: string;
  description?: string;
  audioUrl?: string;
  audioDuration?: number;
  photos?: string[];
  videoUrl?: string;
  tips?: string;
  estimatedMinutes?: number;
  triggerRadiusM?: number;
};

export type UpdateStopInput = Partial<CreateStopInput>;

export type RegisterUserInput = {
  email: string;
  password: string;
  name: string;
};

export type RegisterAgentInput = RegisterUserInput & {
  bio?: string;
  website?: string;
  instagram?: string;
  youtube?: string;
};

// ==================== API RESPONSE TYPES ====================

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
};

export type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

// ==================== FILTER TYPES ====================

export type TourFilters = {
  search?: string;
  city?: string;
  country?: string;
  category?: TourCategory;
  difficulty?: Difficulty;
  minPrice?: number;
  maxPrice?: number;
  freeOnly?: boolean;
};

export type TourSortBy =
  | "newest"
  | "popular"
  | "rating"
  | "price_low"
  | "price_high"
  | "distance";

// ==================== NAVIGATION TYPES ====================

export type NavigationState = {
  isActive: boolean;
  currentStopIndex: number;
  visitedStops: Set<string>;
  userLocation: Coordinates | null;
  distanceToNextStop: number | null;
  isAtStop: boolean;
  currentStop: TourStopDoc | null;
};

export type TourProgress = {
  tourId: string;
  startedAt: Date;
  currentStopIndex: number;
  visitedStopIds: string[];
  tier: TourTier;
};
