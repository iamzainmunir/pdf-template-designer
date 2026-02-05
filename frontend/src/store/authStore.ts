import { create } from 'zustand';
import { authApi } from '@/api/client';

const TOKEN_KEY = 'pdf_designer_token';
const USER_KEY = 'pdf_designer_user';

interface User {
  id: string;
  email: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  loadStored: () => void;
}

function getStored(): { token: string | null; user: User | null } {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const userJson = localStorage.getItem(USER_KEY);
    const user = userJson ? (JSON.parse(userJson) as User) : null;
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  ...getStored(),

  setAuth: (token, user) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    set({ token, user });
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    set({ token: null, user: null });
  },

  login: async (email, password) => {
    const { token, user } = await authApi.login(email, password);
    useAuthStore.getState().setAuth(token, user);
  },

  register: async (email, password) => {
    const { token, user } = await authApi.register(email, password);
    useAuthStore.getState().setAuth(token, user);
  },

  loadStored: () => set(getStored()),
}));
