declare module 'expo-splash-screen' {
  export const preventAutoHideAsync: () => Promise<void>;
  export const hideAsync: () => Promise<void>;
}