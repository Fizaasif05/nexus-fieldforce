import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const ACCESS_KEY = "nff_access_token";
const REFRESH_KEY = "nff_refresh_token";

const isWeb = Platform.OS === "web";
const webStore = typeof window !== "undefined" ? window.localStorage : null;

async function getItem(key: string) {
  if (isWeb) return webStore?.getItem(key) ?? null;
  return AsyncStorage.getItem(key);
}

async function setItem(key: string, value: string) {
  if (isWeb) {
    webStore?.setItem(key, value);
    return;
  }
  await AsyncStorage.setItem(key, value);
}

async function deleteItem(key: string) {
  if (isWeb) {
    webStore?.removeItem(key);
    return;
  }
  await AsyncStorage.removeItem(key);
}

export async function getAccessToken() {
  return getItem(ACCESS_KEY);
}
export async function getRefreshToken() {
  return getItem(REFRESH_KEY);
}
export async function setTokens(access: string, refresh: string) {
  await Promise.all([setItem(ACCESS_KEY, access), setItem(REFRESH_KEY, refresh)]);
}
export async function clearTokens() {
  await Promise.all([deleteItem(ACCESS_KEY), deleteItem(REFRESH_KEY)]);
}
