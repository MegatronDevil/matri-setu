'use client';

import React, { useState, useEffect } from 'react';
import { useAuth, ROLE_LABELS } from '@/lib/auth';
import { authAPI, syncAPI } from '@/lib/api';
import { Settings, Shield, Smartphone, HardDrive, RefreshCw, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';
import { clearUserData, getSyncQueue, syncToServer } from '@/lib/offline';

export default function SettingsPage() {
  const { user } = useAuth();
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passMsg, setPassMsg] = useState({ text: '', type: '' });
  const [queueCount, setQueueCount] = useState(0);
  const [syncMsg, setSyncMsg] = useState('');

  useEffect(() => {
    getSyncQueue().then(q => setQueueCount(q.length)).catch(() => {});
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authAPI.changePassword({ current_password: oldPassword, new_password: newPassword });
      setPassMsg({ text: 'Password successfully changed!', type: 'success' });
      setOldPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPassMsg({ text: err.response?.data?.detail || 'Failed to update password', type: 'error' });
    }
  };

  const handleClearCache = async () => {
    if (confirm('Clear local offline IndexedDB cache on this device?')) {
      await clearUserData();
      setQueueCount(0);
      alert('Local device cache cleared.');
    }
  };

  const handleForceSync = async () => {
    setSyncMsg('Synchronizing...');
    try {
      const res = await syncToServer(syncAPI.push);
      setQueueCount(0);
      setSyncMsg(`Synced ${res.synced} items to server.`);
    } catch (e) {
      setSyncMsg('Sync failed: check network connection.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-primary-500" /> Platform Settings & Storage
        </h1>
        <p className="text-sm text-gray-500">Device offline configuration, account credentials, and system disclaimers</p>
      </div>

      {/* Account Info */}
      <div className="card space-y-4">
        <h3 className="font-bold text-base text-gray-900 border-b border-gray-100 pb-3">User Profile</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-gray-400">Full Name</span>
            <p className="font-semibold text-gray-900 text-sm mt-0.5">{user?.full_name}</p>
          </div>
          <div>
            <span className="text-gray-400">Role Authorization</span>
            <p className="font-semibold text-primary-700 text-sm mt-0.5">{user?.role ? ROLE_LABELS[user.role] : 'Staff'}</p>
          </div>
          <div>
            <span className="text-gray-400">Username</span>
            <p className="font-mono text-gray-700 mt-0.5">{user?.username}</p>
          </div>
          <div>
            <span className="text-gray-400">District / Facility</span>
            <p className="text-gray-700 mt-0.5">{user?.facility_name || user?.district_name || 'Chamoli District'}</p>
          </div>
        </div>
      </div>

      {/* Offline Storage & PWA Management */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2 text-primary-700 font-bold text-base border-b border-gray-100 pb-3">
          <HardDrive className="w-5 h-5" />
          <span>Local Storage & Offline Synchronization (IndexedDB)</span>
        </div>

        <div className="space-y-3 text-xs text-gray-600">
          <p>
            Matri-Setu caches registered patient records and high-risk pregnancy screening criteria in client IndexedDB storage 
            to enable seamless operation during mountain power and telecom outages.
          </p>

          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
            <div>
              <p className="font-semibold text-gray-900">Pending Outbox Queue</p>
              <p className="text-gray-400">{queueCount} records waiting for network upload</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleForceSync}
                className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Force Sync Now
              </button>
              <button
                onClick={handleClearCache}
                className="btn-outline text-xs py-1.5 px-3 text-red-600 border-red-200 hover:bg-red-50"
              >
                Clear Storage
              </button>
            </div>
          </div>
          {syncMsg && <p className="text-xs text-primary-600 font-medium text-center">{syncMsg}</p>}
        </div>
      </div>

      {/* Change Password */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2 text-gray-900 font-bold text-base border-b border-gray-100 pb-3">
          <KeyRound className="w-5 h-5 text-gray-500" />
          <span>Security & Password</span>
        </div>

        {passMsg.text && (
          <div className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 ${
            passMsg.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {passMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{passMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-3 max-w-sm">
          <div>
            <label className="label">Current Password</label>
            <input
              type="password"
              required
              className="input"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
            />
          </div>
          <div>
            <label className="label">New Password</label>
            <input
              type="password"
              required
              className="input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary text-xs py-2 px-4">
            Update Password
          </button>
        </form>
      </div>

      {/* Official Disclaimer */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 space-y-2">
        <div className="flex items-center gap-2 text-primary-900 font-bold text-xs uppercase tracking-wide">
          <Shield className="w-4 h-4 text-primary-600" />
          <span>Clinical & Regulatory Architecture Notice</span>
        </div>
        <p className="text-xs text-primary-800 leading-relaxed">
          Matri-Setu is an operational workflow and communications tool for auxiliary healthcare coordination. 
          It implements demonstration screening criteria aligned with PMSMA objectives. It does not replace 
          the diagnostic evaluation of medical officers, nor does it possess autonomous clinical authority.
        </p>
      </div>
    </div>
  );
}
