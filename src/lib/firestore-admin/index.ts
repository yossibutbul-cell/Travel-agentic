// Server-side Firestore functions using Firebase Admin SDK
// Use these in API routes and server components

export {
  getUserById,
  getUserByEmail,
  createUser,
  updateUser,
  getAgentByUserId,
  createAgent,
} from "./users";

export {
  getTourById,
  getTourStops,
  getPublishedTours,
  getToursByAgent,
  createTour,
  updateTour,
  deleteTour,
  getStopById,
  createTourStop,
  updateTourStop,
  deleteTourStop,
} from "./tours";

export type { TourWithAgentAndStats } from "./tours";
