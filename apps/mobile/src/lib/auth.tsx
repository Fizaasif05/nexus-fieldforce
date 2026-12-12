import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as api from "./endpoints";
import { bootstrapAuthToken, getApiErrorMessage, setAccessTokenMem } from "./api";
import { clearTokens } from "./storage";
import { getQueue, startQueueAutoSync, subscribeQueue } from "./offlineQueue";
import * as SplashScreen from "expo-splash-screen";

type AuthStatus = "loading" | "authenticated" | "anonymous";

type AuthCtx = {
  status: AuthStatus;
  user: api.SessionUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  pendingSync: number;
  syncing: boolean;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<api.SessionUser | null>(null);
  const [pendingSync, setPendingSync] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const refreshQueueCount = useCallback(async () => {
    const q = await getQueue();
    setPendingSync(q.length);
  }, []);

  useEffect(() => {
    void refreshQueueCount();
    { const unsub = subscribeQueue(() => { void refreshQueueCount(); }); return () => { unsub(); }; }
  }, [refreshQueueCount]);

  useEffect(() => {
    const unsub = startQueueAutoSync((r) => {
      setPendingSync(r.remaining);
      setSyncing(false);
      if (r.synced > 0) void refreshQueueCount();
    });
    return () => { unsub(); };
  }, [refreshQueueCount]);

  const refreshMe = useCallback(async () => {
    try {
      const token = await bootstrapAuthToken();
      if (!token) {
        setStatus("anonymous");
        setUser(null);
        return;
      }
      const me = await api.fetchMe();
      setUser(me);
      setStatus("authenticated");
      setSyncing(true);
      void refreshQueueCount();
    } catch {
      try {
        setAccessTokenMem(null);
        await clearTokens();
      } catch {
        // ignore storage errors on web
      }
      setUser(null);
      setStatus("anonymous");
    }
  }, [refreshQueueCount]);
  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (status === "loading") {
        setStatus("anonymous");
      }
    }, 4000);
    return () => clearTimeout(timeout);
  }, [status]);

  useEffect(() => {
    if (status !== "loading") {
      void SplashScreen.hideAsync();
    }
  }, [status]);
  const login = useCallback(async (email: string, password: string) => {
    try {
      const u = await api.login(email.trim(), password);
      setUser(u);
      setStatus("authenticated");
    } catch (e) {
      setStatus("anonymous");
      setUser(null);
      throw new Error(getApiErrorMessage(e));
    }
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setStatus("anonymous");
  }, []);

  const value = useMemo(() => ({ status, user, login, logout, refreshMe, pendingSync, syncing }), [status, user, login, logout, refreshMe, pendingSync, syncing]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used within AuthProvider");
  return v;
}

