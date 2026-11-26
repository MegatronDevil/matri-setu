// Auth context and hooks for Matri-Setu

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI } from './api';

interface User {
  id: string;
  username: string;
  full_name: string;
  role: string;
  email?: string;
  district_id?: string;
  district_name?: string;
  facility_id?: string;
  facility_name?: string;
  is_demo_account?: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  hasRole: (...roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('matrisetu_token');
    const storedUser = localStorage.getItem('matrisetu_user');
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (username: string, password: string) => {
    const data = await authAPI.login(username, password);
    setToken(data.access_token);
    setUser(data.user);
    localStorage.setItem('matrisetu_token', data.access_token);
    localStorage.setItem('matrisetu_user', JSON.stringify(data.user));
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('matrisetu_token');
    localStorage.removeItem('matrisetu_user');
  };

  const hasRole = (...roles: string[]) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{
      user, token, loading, login, logout,
      isAuthenticated: !!user && !!token,
      hasRole,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

// Role permissions
export const ROLE_LABELS: Record<string, string> = {
  asha: 'ASHA Worker',
  anm: 'ANM',
  medical_officer: 'Medical Officer',
  facility: 'Healthcare Facility',
  district_admin: 'District Administrator',
  super_admin: 'Super Admin',
};

export const ROLE_COLORS: Record<string, string> = {
  asha: 'bg-green-100 text-green-800',
  anm: 'bg-blue-100 text-blue-800',
  medical_officer: 'bg-purple-100 text-purple-800',
  facility: 'bg-orange-100 text-orange-800',
  district_admin: 'bg-red-100 text-red-800',
  super_admin: 'bg-gray-100 text-gray-800',
};

// Nav items per role
export const getNavItems = (role: string) => {
  const all = [
    { href: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
    { href: '/patients', label: 'Patients', icon: 'Users' },
    { href: '/patients/register', label: 'Register Patient', icon: 'UserPlus' },
    { href: '/anc', label: 'ANC Records', icon: 'ClipboardList' },
    { href: '/screening', label: 'HRP Screening', icon: 'Shield' },
    { href: '/referrals', label: 'Referrals', icon: 'ArrowRightCircle' },
    { href: '/transport', label: 'Transport', icon: 'Truck' },
    { href: '/followups', label: 'Follow-ups', icon: 'Calendar' },
    { href: '/facilities', label: 'Facilities', icon: 'Building2' },
    { href: '/analytics', label: 'Analytics', icon: 'BarChart3' },
    { href: '/notifications', label: 'Notifications', icon: 'Bell' },
    { href: '/users', label: 'User Management', icon: 'UserCog' },
    { href: '/settings', label: 'Settings', icon: 'Settings' },
  ];

  const roleAccess: Record<string, string[]> = {
    asha: ['Dashboard', 'Patients', 'Register Patient', 'ANC Records', 'Follow-ups', 'Notifications', 'Settings'],
    anm: ['Dashboard', 'Patients', 'Register Patient', 'ANC Records', 'HRP Screening', 'Referrals', 'Transport', 'Follow-ups', 'Notifications', 'Settings'],
    medical_officer: ['Dashboard', 'Patients', 'ANC Records', 'HRP Screening', 'Referrals', 'Transport', 'Follow-ups', 'Facilities', 'Notifications', 'Settings'],
    facility: ['Dashboard', 'Referrals', 'Patients', 'Follow-ups', 'Notifications', 'Settings'],
    district_admin: ['Dashboard', 'Patients', 'Register Patient', 'ANC Records', 'HRP Screening', 'Referrals', 'Transport', 'Follow-ups', 'Facilities', 'Analytics', 'Notifications', 'User Management', 'Settings'],
    super_admin: all.map(i => i.label),
  };

  const allowed = roleAccess[role] || [];
  return all.filter(item => allowed.includes(item.label));
};
