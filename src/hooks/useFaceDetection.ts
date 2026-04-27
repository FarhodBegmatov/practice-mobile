import { useState, useRef, useEffect } from 'react';
import * as ImageManipulator from 'expo-image-manipulator';
import faceEngine from '../utils/faceEngine';

export type LivenessStage = 'IDLE' | 'CENTER' | 'LEFT' | 'RIGHT' | 'SUCCESS' | 'FAILED' | 'TIMEOUT';

interface LivenessState {
  stage: LivenessStage;
  progress: number;
  message: string;
}

export function useFaceDetection(cameraRef: any, isFocused: boolean, isActive: boolean = true) {
  const [state, setState] = useState<LivenessState>({
    stage: 'IDLE',
    progress: 0,
    message: 'Tayyorlanmoqda...',
  });

  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [capturedDescriptor, setCapturedDescriptor] = useState<number[] | null>(null);
  
  const isScanning = useRef(false);
  const isProcessing = useRef(false);
  const stageRef = useRef<LivenessStage>('IDLE');
  const initialCenter = useRef<number | null>(null);
  const lastActiveTime = useRef<number>(Date.now());
  const challengeSequence = useRef<LivenessStage[]>([]);
  const currentStepIndex = useRef<number>(0);

  const generateChallenge = () => {
    const pool: LivenessStage[] = ['LEFT', 'RIGHT'];
    const shuffled = pool.sort(() => Math.random() - 0.5);
    challengeSequence.current = ['CENTER', shuffled[0], 'SUCCESS'];
    currentStepIndex.current = 0;
    stageRef.current = 'CENTER';
    initialCenter.current = null;
    lastActiveTime.current = Date.now();
    
    setState({
      stage: 'CENTER',
      progress: 0,
      message: 'Yuzingizni markazda tuting',
    });
  };

  const nextStep = () => {
    currentStepIndex.current += 1;
    const next = challengeSequence.current[currentStepIndex.current];
    stageRef.current = next;
    lastActiveTime.current = Date.now();

    let msg = '';
    if (next === 'LEFT') msg = 'Boshingizni CHAPGA buring';
    if (next === 'RIGHT') msg = 'Boshingizni O\'NGGA buring';
    if (next === 'SUCCESS') msg = 'Muvaffaqiyatli!';

    setState(prev => ({
      stage: next,
      progress: (currentStepIndex.current / (challengeSequence.current.length - 1)) * 100,
      message: msg,
    }));
  };

  // 4. Ultra-Fast JS Loop (Landmark-free movement tracking)
  const processFrame = async () => {
    if (!isScanning.current || !isFocused || !isActive || !!capturedUri || isProcessing.current) return;

    try {
      if (cameraRef.current) {
        isProcessing.current = true;
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.1, skipProcessing: true, shutterSound: false,
        });

        if (photo?.uri) {
          const resized = await ImageManipulator.manipulateAsync(
            photo.uri,
            [{ resize: { width: 80 } }],
            { base64: true, format: ImageManipulator.SaveFormat.JPEG }
          );

          if (resized.base64) {
            const current = stageRef.current;
            const detection = await faceEngine.detectFace(resized.base64, false, false);
            
            if (detection) {
              const score = detection.score || 0;
              const box = detection.box || detection.detection?.box;

              if (score > 0.4 && box) {
                // Ekranning 80px kengligiga nisbatan yuzning ramka eni (0.0 - 1.0)
                const wRatio = box.width / 80;
                const centerX = (box.x + box.width / 2) / 80;
                
                console.log(`👤 Box: W=${wRatio.toFixed(2)} CX=${centerX.toFixed(2)} | Stage: ${current}`);

                if (current === 'CENTER') {
                  if (centerX > 0.2 && centerX < 0.8) {
                    initialCenter.current = centerX;
                    nextStep();
                  }
                } else if (current === 'LEFT' || current === 'RIGHT') {
                  if (initialCenter.current !== null) {
                    const delta = centerX - initialCenter.current;
                    // Juda sezgir delta (0.04)
                    if (Math.abs(delta) > 0.04 || wRatio < 0.40) {
                      nextStep();
                    }
                  }
                }

                if ((stageRef.current as LivenessStage) === 'SUCCESS') {
                  const hd = await cameraRef.current.takePictureAsync({ 
                    quality: 0.8, 
                    base64: true,
                    shutterSound: false 
                  });
                  setCapturedUri(hd.uri);
                  // Descriptor endi submit paytida olinadi
                  isScanning.current = false;
                  return;
                }
              }
            }
          }
        }
      }
    } catch (e) {
      console.warn('Capture Loop Skip:', e);
    } finally {
      isProcessing.current = false;
    }

    if (isScanning.current && isFocused && isActive && !capturedUri) {
      setTimeout(processFrame, 800);
    }
  };

  const reset = () => {
    setCapturedUri(null);
    setCapturedDescriptor(null);
    generateChallenge();
    isScanning.current = true;
    processFrame();
  };

  useEffect(() => {
    if (isFocused && isActive && !capturedUri) {
      isScanning.current = true;
      generateChallenge();
      processFrame();
    } else {
      isScanning.current = false;
    }
    return () => { isScanning.current = false; };
  }, [isFocused, isActive, capturedUri]);

  return {
    ...state,
    capturedUri,
    capturedDescriptor,
    reset,
  };
}
