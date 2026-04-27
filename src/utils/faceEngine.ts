import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native';
import * as faceapi from '@vladmandic/face-api';
import { decodeJpeg } from '@tensorflow/tfjs-react-native';

class FaceEngine {
  private isInstanceInitialized = false;

  async init(modelUrl: string) {
    if (this.isInstanceInitialized) return;

    try {
      console.log('🚀 FaceEngine: Starting...');
      
      // 1. Force the environment MANUALLY (The "Ultra Senior" bypass)
      (faceapi.env as any).monkeyPatch({
        isBrowser: () => true,
        isNodejs: () => false,
        fetch: global.fetch,
        Canvas: (global as any).HTMLCanvasElement,
        Image: (global as any).HTMLImageElement,
        ImageData: (global as any).ImageData,
        createCanvasElement: () => (global as any).document.createElement('canvas'),
        createImageElement: () => (global as any).document.createElement('img'),
      });

      // 2. Initialize TFJS properly
      await tf.ready();
      
      try {
        if (tf.findBackend('rn-webgl')) {
          await tf.setBackend('rn-webgl');
          console.log('✅ FaceEngine: Using rn-webgl');
        } else {
          await tf.setBackend('cpu');
          console.log('⚠️ FaceEngine: Using CPU (Fallback)');
        }
      } catch (e) {
        console.warn('❌ Backend error, forcing CPU', e);
        await tf.setBackend('cpu');
      }

      // 3. Load models
      console.log('📥 FaceEngine: Loading models...');
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
        faceapi.nets.faceLandmark68TinyNet.loadFromUri(modelUrl),
        faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl),
      ]);

      this.isInstanceInitialized = true;
      console.log('✅ FaceEngine: Ready');
    } catch (error) {
      console.error('❌ FaceEngine: Init failed', error);
      throw error;
    }
  }

  async detectFace(base64: string, withLandmarks = true, withDescriptor = false) {
    if (!this.isInstanceInitialized) return null;

    const start = Date.now();
    try {
      const uint8Array = new Uint8Array(tf.util.encodeString(base64, 'base64'));
      const imageTensor = decodeJpeg(uint8Array);
      
      if (!imageTensor) return null;

      const options = new faceapi.TinyFaceDetectorOptions({ 
        inputSize: 96, 
        scoreThreshold: 0.4 
      });

      let task: any = faceapi.detectSingleFace(imageTensor as any, options);

      if (withLandmarks) {
        task = task.withFaceLandmarks(true); // useTinyLandmarks = true
      }

      if (withDescriptor) {
        task = task.withFaceDescriptor();
      }

      const detection = await task;
      tf.dispose(imageTensor);
      
      console.log(`⏱️ AI: ${Date.now() - start}ms | Found: ${!!detection}`);
      return detection;
    } catch (e) {
      console.error('FaceEngine Error:', e);
      return null;
    }
  }

  // 1. Blink Detection (Eye Aspect Ratio - EAR)
  isBlinking(landmarks: faceapi.FaceLandmarks68): boolean {
    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();

    const getEAR = (eye: faceapi.Point[]) => {
      const v1 = Math.sqrt(Math.pow(eye[1].x - eye[5].x, 2) + Math.pow(eye[1].y - eye[5].y, 2));
      const v2 = Math.sqrt(Math.pow(eye[2].x - eye[4].x, 2) + Math.pow(eye[2].y - eye[4].y, 2));
      const h = Math.sqrt(Math.pow(eye[0].x - eye[3].x, 2) + Math.pow(eye[0].y - eye[3].y, 2));
      return (v1 + v2) / (2.0 * h);
    };

    const leftEAR = getEAR(leftEye);
    const rightEAR = getEAR(rightEye);
    
    // EAR < 0.22 odatda ko'z yumilganini bildiradi
    return (leftEAR + rightEAR) / 2 < 0.22;
  }

  // 2. Head Rotation (Look Right/Left)
  getHeadOrientation(landmarks: any): 'center' | 'left' | 'right' {
    if (!landmarks || typeof landmarks.getNose !== 'function') return 'center';

    try {
      const nose = landmarks.getNose()[0];
      const jaw = landmarks.getJawOutline();
      if (!nose || !jaw || jaw.length < 17) return 'center';
      
      const leftEdge = jaw[0];
      const rightEdge = jaw[16];

      if (!leftEdge || !rightEdge) return 'center';

      const leftDist = Math.abs(nose.x - leftEdge.x);
      const rightDist = Math.abs(nose.x - rightEdge.x);
      const ratio = leftDist / rightDist;

      console.log(`📐 Ratio: ${ratio.toFixed(2)}`);

      if (ratio > 1.3) return 'right'; 
      if (ratio < 0.77) return 'left';
    } catch (e) {
      console.warn('Orientation calc error:', e);
    }
    return 'center';
  }

  get api() {
    return faceapi;
  }
}

export default new FaceEngine();
