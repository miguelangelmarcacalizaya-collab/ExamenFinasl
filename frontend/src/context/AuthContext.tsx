import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { clearTokens, setAccessToken, setRefreshToken, setUser, getAccessToken, getUser } from '../utils/storage';
import client from '../api/client';

interface AuthUser { uuid: string; fullName: string; email: string; role: string; mfaEnabled: boolean; }
interface AuthCtx {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<any>;
  loginMfa: (ticket: string, code: string) => Promise<void>;
  register: (data: any) => Promise<any>;
  logout: () => Promise<void>;
  refreshUser: () => void;
}

const AuthContext = createContext<AuthCtx>(null!);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(getUser());

  useEffect(() => {
    if (getAccessToken()) {
      client.get('/me').then(r => {
        setUserState(r.data);
        setUser(r.data);
      }).catch(() => { clearTokens(); setUserState(null); });
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await client.post('/auth/login', { email, password });
    if (res.data.requiresMfa) return res.data;
    const { accessToken, refreshToken, user: u } = res.data;
    setAccessToken(accessToken);
    setRefreshToken(refreshToken);
    setUser(u);
    setUserState(u);
    return res.data;
  };

  const loginMfa = async (ticket: string, code: string) => {
    const res = await client.post('/auth/mfa/verify', { mfaTicket: ticket, totpCode: code });
    const { accessToken, refreshToken, user: u } = res.data;
    setAccessToken(accessToken);
    setRefreshToken(refreshToken);
    setUser(u);
    setUserState(u);
  };

  const register = async (data: any) => {
    return client.post('/auth/register', data);
  };

  const logout = async () => {
    try { await client.post('/auth/logout'); } catch { /* ignore */ }
    clearTokens();
    setUserState(null);
  };

  const refreshUser = async () => {
    try {
      const res = await client.get('/me');
      setUserState(res.data);
      setUser(res.data);
    } catch { /* ignore */ }
  };

  return (
    <AuthContext.Provider value={{ user, login, loginMfa, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}
