'use client';

import React, { useState, useEffect } from 'react';
import { notificationsAPI } from '@/lib/api';
import { Bell, CheckCheck, Clock, AlertTriangle, ArrowRightCircle, Calendar, Shield } from 'lucide-react';
import Link from 'next/link';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifs = async () => {
    setLoading(true);
    try {
      const data = await notificationsAPI.list();
      setNotifications(data);
    } catch (e) {
      //
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const handleMarkAllRead = async () => {
    await notificationsAPI.markAllRead();
    fetchNotifs();
  };

  const handleMarkOne = async (id: string) => {
    await notificationsAPI.markRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'hrp_flag': return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'referral_submitted':
      case 'referral_approved':
      case 'referral_rejected': return <ArrowRightCircle className="w-5 h-5 text-purple-500" />;
      case 'anc_due':
      case 'followup_overdue': return <Calendar className="w-5 h-5 text-amber-500" />;
      default: return <Bell className="w-5 h-5 text-blue-500" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Bell className="w-6 h-6 text-primary-500" /> Notifications & Alerts
          </h1>
          <p className="text-sm text-gray-500">Real-time alerts for HRP screenings, referrals, and clinical follow-ups</p>
        </div>

        {notifications.some(n => !n.is_read) && (
          <button
            onClick={handleMarkAllRead}
            className="btn-outline flex items-center gap-1.5 text-xs py-1.5 px-3"
          >
            <CheckCheck className="w-4 h-4" /> Mark all as read
          </button>
        )}
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="card text-center py-12 text-gray-400">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="card text-center py-12 text-gray-400">No notifications found.</div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.is_read && handleMarkOne(n.id)}
              className={`card flex items-start gap-4 p-4 transition-colors cursor-pointer ${
                n.is_read ? 'bg-white opacity-80' : 'bg-primary-50/40 border-primary-200'
              }`}
            >
              <div className="p-2 rounded-xl bg-white shadow-sm flex-shrink-0">
                {getIcon(n.notification_type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className={`text-sm font-semibold ${n.is_read ? 'text-gray-800' : 'text-primary-900'}`}>
                    {n.title}
                  </h4>
                  <span className="text-[10px] text-gray-400">
                    {n.created_at ? new Date(n.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : ''}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">{n.message}</p>
                <div className="mt-2 flex items-center gap-3 text-xs">
                  {n.related_patient_id && (
                    <Link
                      href={`/patients/${n.related_patient_id}`}
                      className="text-primary-600 font-medium hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View Patient Record →
                    </Link>
                  )}
                  {n.related_referral_id && (
                    <Link
                      href={`/referrals/${n.related_referral_id}`}
                      className="text-secondary-600 font-medium hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      View Referral Document →
                    </Link>
                  )}
                </div>
              </div>
              {!n.is_read && (
                <span className="w-2.5 h-2.5 rounded-full bg-primary-500 flex-shrink-0 mt-2" />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
