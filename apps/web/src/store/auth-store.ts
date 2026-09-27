import { create } from 'zustand';

interface User {
  id: number;
  email: string;
  name: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: typeof window !== 'undefined' ? localStorage.getItem('prepmate_token') : null,
  user: null, // We'd typically decode the JWT or fetch user details on mount
  isAuthenticated: typeof window !== 'undefined' ? !!localStorage.getItem('prepmate_token') : false,
  login: (token, user) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('prepmate_token', token);
    }
    set({ token, user, isAuthenticated: true });
  },
  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('prepmate_token');
    }
    set({ token: null, user: null, isAuthenticated: false });
  },
}));
