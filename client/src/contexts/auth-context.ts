import { createContext, useContext } from 'react';

export type StaffRole = 'bếp' | 'thu ngân' | 'quản lý';

export interface StaffProfile {
  ma_tai_khoan: number;
  ten_dang_nhap: string;
  ho_ten: string;
  vai_tro: StaffRole;
  can_doi_mat_khau: boolean;
  csrf_token?: string;
}

export interface AuthContextValue {
  staff: StaffProfile | null;
  loading: boolean;
  login: (ten_dang_nhap: string, mat_khau: string) => Promise<StaffProfile>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  markPasswordChanged: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function getHomeRouteForRole(role: StaffRole): string {
  switch (role) {
    case 'bếp':
      return '/bep';
    case 'thu ngân':
      return '/thu-ngan';
    case 'quản lý':
      return '/quan-ly/thuc-don';
  }
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
