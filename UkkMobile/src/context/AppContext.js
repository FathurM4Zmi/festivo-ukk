import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  loginAccount,
  registerAccount,
  fetchProfile,
  setAuthToken,
  restoreAuthToken,
  setUnauthorizedHandler,
  subscribeNetwork,
  isOnline,
  ApiError,
} from '../api';
import { cacheGet, cacheSet, cacheRemove, clearAllCache, CACHE_KEYS } from '../utils/storage';
import { resetToLogin } from '../navigation/navigationRef';

const AppContext = createContext();

const ADMIN_REJECT_MESSAGE = 'Akun admin hanya dapat menggunakan panel web.';

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [online, setOnline] = useState(isOnline());
  const [sessionExpired, setSessionExpired] = useState(false);
  const userRef = useRef(null);

  const applyUser = useCallback(async (nextUser) => {
    userRef.current = nextUser;
    setUser(nextUser);
    if (nextUser) await cacheSet(CACHE_KEYS.user, nextUser);
    else await cacheRemove(CACHE_KEYS.user);
  }, []);

  const clearSession = useCallback(async () => {
    await setAuthToken(null);
    await applyUser(null);
    await clearAllCache();
  }, [applyUser]);

  /** 401 global: hapus sesi dan arahkan ke Login (FRD 3.1). */
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!userRef.current) return;
      clearSession().then(() => {
        setSessionExpired(true);
        resetToLogin();
      });
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => subscribeNetwork((value) => setOnline(value)), []);

  /** Pemulihan sesi saat aplikasi dibuka (Splash / F-AUTH-03). */
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await restoreAuthToken();
        const cachedUser = await cacheGet(CACHE_KEYS.user);
        if (!token) {
          if (active && cachedUser) await applyUser(null);
          return;
        }

        // Tampilkan data cache lebih dulu agar bisa dibuka offline.
        if (active && cachedUser) {
          userRef.current = cachedUser;
          setUser(cachedUser);
        }

        try {
          const profile = await fetchProfile();
          if (!active) return;
          if (profile?.role !== 'customer') {
            await clearSession();
            return;
          }
          await applyUser(profile);
        } catch (err) {
          if (err?.status === 401) {
            await clearSession();
          } else if (err?.status === 0 && cachedUser?.role === 'customer') {
            // Offline: pertahankan sesi dari cache agar tiket lunas tetap bisa dibuka.
            userRef.current = cachedUser;
            setUser(cachedUser);
          } else if (err?.status === 404) {
            await clearSession();
          } else if (active) {
            await applyUser(cachedUser?.role === 'customer' ? cachedUser : null);
          }
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applyUser, clearSession]);

  const login = useCallback(
    async (email, password) => {
      const data = await loginAccount(email, password);
      if (data?.user?.role !== 'customer') {
        // FRD modul AUTH: akun non-customer ditolak dan sesi tidak disimpan.
        throw new ApiError(ADMIN_REJECT_MESSAGE, 403);
      }
      await setAuthToken(data.token);
      await applyUser(data.user);
      setSessionExpired(false);
      return data.user;
    },
    [applyUser]
  );

  const register = useCallback(
    async ({ name, email, password, phone }) => {
      const data = await registerAccount({ name, email, password, phone });
      await setAuthToken(data.token);
      await applyUser(data.user);
      setSessionExpired(false);
      return data.user;
    },
    [applyUser]
  );

  const logout = useCallback(async () => {
    await clearSession();
  }, [clearSession]);

  return (
    <AppContext.Provider
      value={{
        user,
        isLoading,
        online,
        sessionExpired,
        clearSessionExpired: () => setSessionExpired(false),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
