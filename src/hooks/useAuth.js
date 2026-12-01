
import { useCallback, useEffect, useState } from "react";
import { apiFetch, TOKEN_KEY } from "../utils/api";

const API_URL = "http://localhost:5001/api";

export function useAuth() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // RESTORE AND VERIFY SAVED LOGIN SESSION
  useEffect(() => {
    let isMounted = true;

    async function verifySession() {
      const token = localStorage.getItem(TOKEN_KEY);

      if (!token) {
        if (isMounted) setAuthLoading(false);
        return;
      }

      try {
        const response = await apiFetch(`${API_URL}/auth/me`);
        const result = await response.json();

        if (!isMounted) return;

        if (response.ok && result.success && result.user) {
          setUser(result.user);
        } else {
          localStorage.removeItem(TOKEN_KEY);
        }
      } catch {
        localStorage.removeItem(TOKEN_KEY);
      } finally {
        if (isMounted) {
          setAuthLoading(false);
        }
      }
    }

    verifySession();

    return () => {
      isMounted = false;
    };
  }, []);

  // LOGIN
  const login = useCallback((result) => {
    localStorage.setItem(TOKEN_KEY, result.token);
    setUser(result.user);
  }, []);

  // LOGOUT
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  return {
    user,
    authLoading,
    login,
    logout,
  };
}
