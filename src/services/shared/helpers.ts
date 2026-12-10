import { collection, getDocs } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { getFirebaseConfigStatus } from "@/config/college";
import { getFirebaseServices } from "@/lib/firebase/client";
import type { AttachmentRef } from "@/types/domain";

export function isUsingDemoAdapter(): boolean {
  const status = getFirebaseConfigStatus();
  return !status.isConfigured && !status.useEmulators && status.isDemoModeEnabled;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function randomId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function readCollectionAll<T>(collectionName: string): Promise<T[]> {
  const services = getFirebaseServices()!;
  const snap = await getDocs(collection(services.db, collectionName));
  return snap.docs.map((d) => d.data() as T);
}

export async function uploadAttachment(path: string, file: File): Promise<AttachmentRef> {
  if (isUsingDemoAdapter()) {
    return {
      name: file.name,
      url: URL.createObjectURL(file),
      storagePath: path,
      sizeBytes: file.size,
      mimeType: file.type,
    };
  }
  const services = getFirebaseServices()!;
  const storageRef = ref(services.storage, path);
  await uploadBytes(storageRef, file);
  const url = await getDownloadURL(storageRef);
  return {
    name: file.name,
    url,
    storagePath: path,
    sizeBytes: file.size,
    mimeType: file.type,
  };
}
