import { createContext, useContext, useState, type ReactNode } from 'react';
import { apiRequest, setInMemoryToken } from '../services/apiClient.ts';
import type { User, VehicleTier } from '../types/index.ts';

interface AuthContextValue {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    email: string;
    password: string;
    displayName: string;
    phone: string;
    preferredTier: VehicleTier;
  }) => Promise<void>;
  bootstrapAdmin: (input: {
    email: string;
    password: string;
    displayName: string;
    passcode?: string;
  }) => Promise<void>;
  enterDemoWorkspace: () => Promise<void>;
  updateProfile: (input: { displayName: string; phone: string; preferredTier: VehicleTier }) => Promise<void>;
  uploadAvatar: (imageDataUrl: string) => Promise<void>;
  removeAvatar: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const applyAuthResult = (data: { accessToken: string; user: User }) => {
    setInMemoryToken(data.accessToken);
    setUser(data.user);
  };

  const login = async (email: string, password: string) => {
    const res = await apiRequest<{ accessToken: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    applyAuthResult(res.data);
  };

  const register = async (input: {
    email: string;
    password: string;
    displayName: string;
    phone: string;
    preferredTier: VehicleTier;
  }) => {
    const res = await apiRequest<{ accessToken: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    applyAuthResult(res.data);
  };

  const bootstrapAdmin = async (input: {
    email: string;
    password: string;
    displayName: string;
    passcode?: string;
  }) => {
    const res = await apiRequest<{ accessToken: string; user: User }>('/auth/bootstrap-admin', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    applyAuthResult(res.data);
  };

  const enterDemoWorkspace = async () => {
    const res = await apiRequest<{ accessToken: string; user: User }>('/auth/demo-session', {
      method: 'POST',
    });
    applyAuthResult(res.data);
  };

  const updateProfile = async (input: { displayName: string; phone: string; preferredTier: VehicleTier }) => {
    const res = await apiRequest<User>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    setUser(res.data);
  };

  const uploadAvatar = async (imageDataUrl: string) => {
    const res = await apiRequest<User>('/auth/avatar', {
      method: 'POST',
      body: JSON.stringify({ imageDataUrl }),
    });
    setUser(res.data);
  };

  const removeAvatar = async () => {
    const res = await apiRequest<User>('/auth/avatar', {
      method: 'DELETE',
    });
    setUser(res.data);
  };

  const logout = () => {
    setInMemoryToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        bootstrapAdmin,
        enterDemoWorkspace,
        updateProfile,
        uploadAvatar,
        removeAvatar,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
