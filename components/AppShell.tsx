'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth, getNavItems, ROLE_LABELS, ROLE_COLORS } from '@/lib/auth';
import { notificationsAPI, syncAPI } from '@/lib/api';
import {
  LayoutDashboard, Users, UserPlus, ClipboardList, Shield,
  ArrowRightCircle, Truck, Calendar, Building2, BarChart3,
  Bell, UserCog, Settings, LogOut, Menu, X, Wifi, WifiOff,
  RefreshCw, CheckCircle2, AlertCircle, HeartHandshake
} from 'lucide-react';
import { useOnlineStatus, syncToServer, getSyncQueue } from '@/lib/offline';

const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard, Users, UserPlus, ClipboardList, Shield,
  ArrowRightCircle, Truck, Calendar, Building2, BarChart3,
  Bell, UserCog, Settings
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [syncCount, setSyncCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState('');
  const [isOnline, setIsOnline] = useState(true);

  // Online status hook
  useEffect(() => {
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Fetch unread notifications and pending sync queue
  useEffect(() => {
    if (!isAuthenticated) return;

    const checkData = async () => {
      try {
        const notifs = await notificationsAPI.list();
        const unread = notifs.filter((n: any) => !n.is_read).length;
        setUnreadCount(unread);
      } catch (err) {
        // Silent in offline mode
      }

      try {
        const queue = await getSyncQueue();
        setSyncCount(queue.length);
      } catch (e) {
        // IDB might not be supported in some environments
      }
    };

    checkData();
    const interval = setInterval(checkData, 15000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const handleManualSync = async () => {
    if (!isOnline) {
      setSyncStatusMsg('Cannot sync while offline');
      setTimeout(() => setSyncStatusMsg(''), 3000);
      return;
    }

    setIsSyncing(true);
    setSyncStatusMsg('Synchronizing...');
    try {
      const res = await syncToServer(syncAPI.push);
      setSyncCount(0);
      setSyncStatusMsg(`Synced ${res.synced} items`);
    } catch (err) {
      setSyncStatusMsg('Sync error');
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncStatusMsg(''), 4000);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-healthcare-bg">
        <div className="text-center">
          <div className="animate-spin w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Authenticating...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated && pathname !== '/login' && pathname !== '/') {
    router.replace('/login');
    return null;
  }

  const navItems = user ? getNavItems(user.role) : [];

  return (
    <div className="min-h-screen bg-healthcare-bg flex flex-col">
      {/* Top Warning Banner if Offline */}
      {!isOnline && (
        <div className="bg-amber-500 text-white px-4 py-1.5 text-xs font-medium text-center flex items-center justify-center gap-2">
          <WifiOff className="w-4 h-4" />
          <span>Offline Mode Active. Cached records available. New entries will sync when connectivity resumes.</span>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Mobile Sidebar Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-healthcare-border flex flex-col transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Logo / Header */}
          <div className="h-16 flex items-center justify-between px-5 border-b border-healthcare-border">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary-600 to-secondary-500 flex items-center justify-center text-white shadow-sm font-bold text-lg">
                M
              </div>
              <div>
                <span className="font-bold text-gray-900 tracking-tight text-base">Matri-Setu</span>
                <span className="block text-[10px] text-secondary-600 font-medium -mt-1">Maternal Care Network</span>
              </div>
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User badge */}
          {user && (
            <div className="p-4 mx-3 my-3 bg-gray-50 rounded-xl border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm">
                  {user.full_name?.charAt(0) || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{user.full_name}</p>
                  <span className={`inline-block text-[10px] px-2 py-0.5 rounded font-medium mt-0.5 ${ROLE_COLORS[user.role] || 'bg-gray-100 text-gray-800'}`}>
                    {ROLE_LABELS[user.role] || user.role}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
            {navItems.map((item) => {
              const Icon = ICON_MAP[item.icon] || LayoutDashboard;
              const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-primary-600' : 'text-gray-400'}`} />
                  <span className="flex-1">{item.label}</span>
                  {item.label === 'Notifications' && unreadCount > 0 && (
                    <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Sync & Logout Footer */}
          <div className="p-3 border-t border-healthcare-border space-y-2">
            {/* Sync Status Button */}
            <button
              onClick={handleManualSync}
              disabled={isSyncing}
              className="w-full flex items-center justify-between px-3 py-2 text-xs bg-gray-50 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors"
            >
              <div className="flex items-center gap-2">
                <RefreshCw className={`w-3.5 h-3.5 text-gray-400 ${isSyncing ? 'animate-spin text-primary-500' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : syncCount > 0 ? `${syncCount} Pending Sync` : 'Offline Sync: Ready'}</span>
              </div>
              {isOnline ? (
                <span className="w-2 h-2 rounded-full bg-green-500" title="Online" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-amber-500" title="Offline" />
              )}
            </button>
            {syncStatusMsg && (
              <p className="text-[10px] text-center text-primary-600 font-medium">{syncStatusMsg}</p>
            )}

            <button
              onClick={logout}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Top Navbar */}
          <header className="h-16 bg-white border-b border-healthcare-border flex items-center justify-between px-4 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-lg"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="hidden sm:block">
                <h2 className="text-sm font-semibold text-gray-800">
                  {user?.facility_name || user?.district_name || 'Uttarakhand Maternal Health'}
                </h2>
                <p className="text-xs text-gray-400">
                  {user?.role ? ROLE_LABELS[user.role] : 'Healthcare System'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Online/Offline indicator */}
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-gray-100 text-gray-700">
                {isOnline ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="hidden md:inline text-[11px] font-medium">Online</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="hidden md:inline text-[11px] font-medium">Offline</span>
                  </>
                )}
              </div>

              {/* Notification icon */}
              <Link
                href="/notifications"
                className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-lg"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
                )}
              </Link>
            </div>
          </header>

          {/* Page Content */}
          <main className="flex-1 overflow-y-auto p-4 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
