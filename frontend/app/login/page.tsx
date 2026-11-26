'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, ROLE_LABELS } from '@/lib/auth';
import { ArrowRight, Lock, User, AlertCircle, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

const DEMO_CREDENTIALS = [
  { role: 'anm', username: 'anm.geeta', pass: 'ANM@2024', label: 'ANM (Geeta Bisht)', facility: 'Joshimath CHC' },
  { role: 'medical_officer', username: 'dr.sharma', pass: 'Doctor@2024', label: 'Medical Officer (Dr. Sharma)', facility: 'Chamoli DH' },
  { role: 'asha', username: 'asha.sunita', pass: 'ASHA@2024', label: 'ASHA (Sunita Rawat)', facility: 'Auli Village' },
  { role: 'district_admin', username: 'dist.admin', pass: 'District@2024', label: 'District Admin (Dr. Joshi)', facility: 'Chamoli District' },
  { role: 'facility', username: 'facility.chamoli', pass: 'Facility@2024', label: 'Facility User', facility: 'Chamoli District Hospital' },
];

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Please enter both username and password');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await login(username, password);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setLoading(true);
    setError('');
    try {
      await login(u, p);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-healthcare-bg flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2 mb-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary-600 to-secondary-500 flex items-center justify-center text-white font-black text-2xl shadow-md">
            M
          </div>
        </Link>
        <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">
          Sign In to Matri-Setu
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Maternal Healthcare Coordination Platform · Uttarakhand
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="card p-8 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-3 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Username / Employee ID</label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. anm.geeta"
                  className="input pl-9"
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input pl-9"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 shadow-sm text-sm"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Login Buttons */}
          <div className="pt-4 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider text-center mb-3">
              One-Click Demo Roles
            </p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_CREDENTIALS.map((demo) => (
                <button
                  key={demo.role}
                  type="button"
                  onClick={() => handleQuickLogin(demo.username, demo.pass)}
                  className="flex items-center justify-between px-3 py-2 border border-gray-200 rounded-lg text-xs hover:bg-gray-50 text-left transition-colors"
                >
                  <div>
                    <span className="font-semibold text-gray-800">{demo.label}</span>
                    <span className="block text-[10px] text-gray-400">{demo.facility}</span>
                  </div>
                  <span className="text-[10px] text-primary-600 font-medium">Login →</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Notice: For clinical evaluation and coordination demonstration only.
        </p>
      </div>
    </div>
  );
}
