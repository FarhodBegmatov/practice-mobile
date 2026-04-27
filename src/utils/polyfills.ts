/**
 * Global Polyfills for TensorFlow.js and Face-API.js in React Native
 * This file must be imported at the very top of your application entry point.
 */

// 1. Basic Process/Env polyfill
if (typeof global.process === 'undefined') {
  (global as any).process = { env: { NODE_ENV: 'production' } };
}

// 2. Window/Document stubs for library environment detection
try {
  (global as any).window = global;
  if (!(global as any).navigator) {
    (global as any).navigator = { userAgent: 'react-native' };
  }
} catch (e) {}

const documentStub = {
  createElement: (type: string) => {
    const el: any = {
      nodeName: type.toUpperCase(),
      getContext: () => ({
        fillRect: () => {},
        drawImage: () => {},
        getImageData: () => ({ data: new Uint8ClampedArray(), width: 0, height: 0 }),
        measureText: () => ({ width: 0 }),
      }),
      style: {},
      width: 0,
      height: 0,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    return el;
  },
  addEventListener: () => {},
  removeEventListener: () => {},
  querySelectorAll: () => [],
  getElementById: () => null,
};

try {
  (global as any).document = (global as any).document || documentStub;
} catch (e) {}

// 3. Essential Class stubs for library compatibility (instanceof checks)
if (!(global as any).Window) (global as any).Window = class {};
if (!(global as any).Document) (global as any).Document = class {};
if (!(global as any).HTMLImageElement) (global as any).HTMLImageElement = class {};
if (!(global as any).HTMLCanvasElement) {
  (global as any).HTMLCanvasElement = class {
    getContext() { return { fillRect: () => {}, drawImage: () => {} }; }
  };
}
if (!(global as any).HTMLVideoElement) (global as any).HTMLVideoElement = class {};
if (!(global as any).CanvasRenderingContext2D) (global as any).CanvasRenderingContext2D = class {};

if (!(global as any).ImageData) {
  (global as any).ImageData = class {
    constructor(data: any, width: number, height: number) {
      (this as any).data = data;
      (this as any).width = width;
      (this as any).height = height;
    }
  };
}

// 4. Data handling polyfills (Base64/Binary)
if (!(global as any).Blob) {
  (global as any).Blob = class {
    constructor(parts: any[]) { (this as any).parts = parts; }
  };
}

if (!(global as any).FileReader) {
  (global as any).FileReader = class {
    readAsDataURL() {}
    onload() {}
  };
}

// 5. Text Encoding/Decoding (if missing)
// import 'text-encoding-polyfill'; // Uncomment if you face encoding issues

console.log('✅ Senior-level Global Polyfills for Face-API.js Loaded');
