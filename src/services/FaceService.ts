/**
 * FaceService - Expo Go Compatible Version
 *
 * In Expo Go, native modules (expo-face-detector, face-api.js) cannot be used.
 * The correct architecture: capture photo on device, send to backend for face verification.
 * The backend handles all face recognition logic.
 */
class FaceService {
  /**
   * Validates that the URI is non-empty (basic sanity check).
   * Actual face recognition is handled server-side.
   */
  async hasFaceInImage(uri: string): Promise<boolean> {
    return !!uri && uri.length > 0;
  }
}

export default new FaceService();
