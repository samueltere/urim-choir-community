import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';
import { uploadToCloudinary } from './cloudinary';

export async function uploadMedia(
  file: File,
  opts: { cloudinaryFolder: string; firebasePath: string }
): Promise<string> {
  try {
    return await uploadToCloudinary(file, opts.cloudinaryFolder);
  } catch (cloudinaryError: any) {
    // Cloudinary is optional. Fall back to Firebase Storage when available.
    try {
      if (storage) {
        const storageRef = ref(storage, opts.firebasePath);
        const snapshot = await uploadBytes(storageRef, file);
        return await getDownloadURL(snapshot.ref);
      }
    } catch {
      // Ignore and return unified actionable message below.
    }
    throw new Error(
      'Upload backend is not ready. Configure Cloudinary (cloud name + unsigned preset) or enable Firebase Storage.'
    );
  }
}
