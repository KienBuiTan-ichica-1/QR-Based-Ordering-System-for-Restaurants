import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { apiRequest, setCsrfToken } from '../lib/api';
import { AuthContext, type StaffProfile } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await apiRequest<StaffProfile>('/api/auth/me');
      if (data.csrf_token) setCsrfToken(data.csrf_token);
      setStaff(data);
    } catch {
      setStaff(null);
      setCsrfToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (ten_dang_nhap: string, mat_khau: string) => {
    const data = await apiRequest<StaffProfile>('/api/auth/dang-nhap', {
      method: 'POST',
      body: { ten_dang_nhap, mat_khau },
    });
    if (data.csrf_token) setCsrfToken(data.csrf_token);
    setStaff(data);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/dang-xuat', { method: 'POST' });
    } finally {
      setStaff(null);
      setCsrfToken(null);
    }
  }, []);

  const markPasswordChanged = useCallback(() => {
    setStaff((prev) => (prev ? { ...prev, can_doi_mat_khau: false } : null));
  }, []);

  return (
    <AuthContext.Provider value={{ staff, loading, login, logout, refresh, markPasswordChanged }}>
      {children}
    </AuthContext.Provider>
  );
}
