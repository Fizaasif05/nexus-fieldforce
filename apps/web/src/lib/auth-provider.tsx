import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AuthContext, type AuthStatus } from "./auth";
import * as api from "./api/endpoints";
import { getApiErrorMessage } from "./api/http";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<api.SessionUser | null>(null);

  const refresh = useCallback(async () => {
    const u = await api.refreshSession();
    if (u) {
      setUser(u);
      setStatus("authenticated");
    } else {
      setUser(null);
      setStatus("anonymous");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const u = await api.login({ email, password });
      setUser(u);
      setStatus("authenticated");
    } catch (err) {
      setStatus("anonymous");
      setUser(null);
      throw new Error(getApiErrorMessage(err));
    }
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setStatus("anonymous");
  }, []);

  const value = useMemo(() => ({ status, user, login, logout, refresh }), [status, user, login, logout, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
