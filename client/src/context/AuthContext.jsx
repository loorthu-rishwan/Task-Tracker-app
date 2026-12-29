import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  getCurrentUser,
  loginUser,
  registerUser,
  logoutUser,
} from '../services/authService';
import { setUnauthorizedHandler } from '../services/api';
import {
  getStoredToken,
  setStoredToken,
  clearStoredToken,
} from '../utils/tokenStorage';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()));

  const clearAuthState = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  // Register global 401 handler so expired/invalid tokens log the user out cleanly.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearAuthState();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearAuthState]);

  // Validate stored JWT on initial app load via GET /auth/me.
  useEffect(() => {
    const storedToken = getStoredToken();
    if (!storedToken) {
      setIsLoading(false);
      return undefined;
    }

    let isCancelled = false;

    async function verifySession() {
      try {
        const currentUser = await getCurrentUser();
        if (!isCancelled) {
          setUser(currentUser);
          setToken(storedToken);
        }
      } catch {
        if (!isCancelled) {
          clearAuthState();
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    verifySession();

    return () => {
      isCancelled = true;
    };
  }, [clearAuthState]);

  const login = useCallback(async (credentials) => {
    const data = await loginUser(credentials);
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    // Registration endpoint does not issue a JWT, so do not auto-authenticate.
    return registerUser(payload);
  }, []);

  const logout = useCallback(async () => {
    clearAuthState();
    await logoutUser();
  }, [clearAuthState]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, token, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
