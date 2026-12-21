import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/index.js';
import { setUnauthorizedHandler } from '../api/client.js';
import { tokenStore } from '../api/tokenStore.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()));

  const value = useMemo(
    () => ({
      user,
      loading,
      async login(credentials) {
        const result = await api.login(credentials);
        tokenStore.set(result.token);
        setUser(result.user);
      },
      logout() {
        tokenStore.clear();
        setUser(null);
      },
    }),
    [user, loading],
  );

  useEffect(() => {
    // Clearing the user makes ProtectedRoute redirect to /login.
    setUnauthorizedHandler(() => {
      tokenStore.clear();
      setUser(null);
    });
    if (!tokenStore.get()) return;
    api
      .me()
      .then(setUser)
      // A 401 is handled by the interceptor. Other failures keep the token for a later reload.
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
