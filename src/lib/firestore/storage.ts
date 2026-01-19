import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
  listAll,
} from "firebase/storage";
import { storage } from "@/lib/firebase";

// Upload file to Firebase Storage
export async function uploadFile(
  path: string,
  file: File | Blob
): Promise<string> {
  const storageRef = ref(storage, path);
  const snapshot = await uploadBytes(storageRef, file);
  const downloadURL = await getDownloadURL(snapshot.ref);
  return downloadURL;
}

// Upload tour cover image
export async function uploadTourCoverImage(
  tourId: string,
  file: File | Blob
): Promise<string> {
  const path = `tours/${tourId}/cover.${getFileExtension(file)}`;
  return uploadFile(path, file);
}

// Upload tour stop audio
export async function uploadStopAudio(
  tourId: string,
  stopId: string,
  file: File | Blob
): Promise<string> {
  const path = `tours/${tourId}/stops/${stopId}/audio.${getFileExtension(file)}`;
  return uploadFile(path, file);
}

// Upload tour stop photo
export async function uploadStopPhoto(
  tourId: string,
  stopId: string,
  file: File | Blob,
  index: number
): Promise<string> {
  const path = `tours/${tourId}/stops/${stopId}/photo_${index}.${getFileExtension(file)}`;
  return uploadFile(path, file);
}

// Upload user avatar
export async function uploadUserAvatar(
  userId: string,
  file: File | Blob
): Promise<string> {
  const path = `users/${userId}/avatar.${getFileExtension(file)}`;
  return uploadFile(path, file);
}

// Delete file from Firebase Storage
export async function deleteFile(path: string): Promise<void> {
  const storageRef = ref(storage, path);
  await deleteObject(storageRef);
}

// Delete tour files (cover, all stops media)
export async function deleteTourFiles(tourId: string): Promise<void> {
  const tourRef = ref(storage, `tours/${tourId}`);

  try {
    const listResult = await listAll(tourRef);

    // Delete all items in the tour folder
    await Promise.all(
      listResult.items.map((item) => deleteObject(item))
    );

    // Delete items in subfolders (stops)
    for (const prefix of listResult.prefixes) {
      const subListResult = await listAll(prefix);
      await Promise.all(
        subListResult.items.map((item) => deleteObject(item))
      );
    }
  } catch (error) {
    // Folder might not exist, ignore error
    console.error("Error deleting tour files:", error);
  }
}

// Get file extension from File or Blob
function getFileExtension(file: File | Blob): string {
  if (file instanceof File) {
    const parts = file.name.split(".");
    return parts[parts.length - 1] || "bin";
  }

  // For Blob, try to infer from type
  const typeMap: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/webm": "webm",
    "video/mp4": "mp4",
    "video/webm": "webm",
  };

  return typeMap[file.type] || "bin";
}

// Convert base64 to Blob
export function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteCharacters = atob(base64.split(",")[1]);
  const byteNumbers = new Array(byteCharacters.length);

  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }

  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
}
