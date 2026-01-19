// Re-export all Firestore types and functions

// Types
export * from "./types";

// User operations
export {
  getUserById,
  getUserByEmail,
  createUser,
  updateUser,
  getUserWithAgent,
  createAgent,
  getAgentByUserId,
  getAgentById,
} from "./users";

// Tour operations
export {
  getTourById,
  getTourWithStops,
  getToursByAgent,
  getPublishedTours,
  createTour,
  updateTour,
  deleteTour,
  getTourStops,
  createTourStop,
  updateTourStop,
  deleteTourStop,
  reorderTourStops,
} from "./tours";

// Tour start operations
export {
  getTourStartById,
  getUserTourStarts,
  getUserLatestTourStart,
  startTour,
  updateTourProgress,
  completeTour,
  getTourStats,
  getAgentTourStarts,
} from "./tourStarts";

// Review operations
export {
  getReviewById,
  getTourReviews,
  getUserTourReview,
  createReview,
  updateReview,
  deleteReview,
  getTourAverageRating,
  getAgentTourReviews,
} from "./reviews";

// Storage operations
export {
  uploadFile,
  uploadTourCoverImage,
  uploadStopAudio,
  uploadStopPhoto,
  uploadUserAvatar,
  deleteFile,
  deleteTourFiles,
  base64ToBlob,
} from "./storage";
