import { createContext, useContext, useEffect, useState } from 'react';
import { api, initApi, getToken, setToken } from './api';

// Porta de web/src/auth.jsx, com arranque assíncrono (lê token guardado).
const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      await initApi();
      if (!getToken()) { setLoading(false); return; }
      try {
        const d = await api.get('/auth/me');
        setUser(d.user);
      } catch {
        await setToken(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function login(email, password) {
    const { token, user } = await api.post('/auth/login', { email, password });
    await setToken(token);
    setUser(user);
    return user;
  }

  async function logout() {
    await setToken(null);
    setUser(null);
  }

  const isRep = user?.role === 'representante';
  return (
    <AuthCtx.Provider value={{ user, loading, login, logout, isRep }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
