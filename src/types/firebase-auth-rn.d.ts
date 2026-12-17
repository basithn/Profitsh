import type { Persistence } from 'firebase/auth';

// Firebase ships getReactNativePersistence only in its React Native build, and its TypeScript
// entry point leaves it out. Metro picks the React Native build at runtime.
declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
  }): Persistence;
}
