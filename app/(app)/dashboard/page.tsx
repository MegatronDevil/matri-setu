'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { dashboardAPI, referralsAPI } from '@/lib/api';
import {
  Users, ClipboardList, AlertTriangle, ArrowRightCircle,
  CheckCircle, Clock, Bell, TrendingUp, Shield, Truck,
  UserPlus, Eye, Calendar, Building2
} from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import Link from 'next/link';

const COLORS = ['#1E5AA8', '#159A91', '#E87575', '#F59E0B', '#10B981', '#6366F1', '#F43F5E', '#8B5CF6'];

function StatCard({ icon: Icon, label, value, color, href }: any) {
  const card = (
    <div className={`card flex items-center gap-4 hover:shadow-card-hover transition-shadow ${href ? 'cursor-pointer' : ''}`}>
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  );
  return href ? <Link href={href}>{card}</Link> : card;
}

export default function Dashboard() {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [referralAnalytics, setReferralAnalytics] = useState<any>(null);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [loading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    setFetchLoading(true);
    Promise.all([dashboardAPI.summary(), referralsAPI.list({ limit: 5 })])
      .then(([summary, refs]) => {
        setData(summary);
        setReferralAnalytics(refs);
      })
      .catch(() => setError('Failed to load dashboard data'))
      .finally(() => setFetchLoading(false));
  }, [isAuthenticated]);

  if (loading || fetchLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full mx-auto mb-3"></div>
          <p className="text-gray-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card text-center py-12">
        <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <p className="text-gray-600">{error}</p>
        <button onClick={() => window.location.reload()} className="btn-primary mt-4">Retry</button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const monthly = data?.monthly_registrations || [];
  const recentPatients = data?.recent_patients || [];

  const referralStatusData = referralAnalytics ? [
    { name: 'Submitted', value: referralAnalytics.referrals?.filter((r: any) => r.status === 'submitted').length || 0 },
    { name: 'Approved', value: referralAnalytics.referrals?.filter((r: any) => r.status === 'approved').length || 0 },
    { name: 'Completed', value: referralAnalytics.referrals?.filter((r: any) => r.status === 'completed').length || 0 },
    { name: 'Rejected', value: referralAnalytics.referrals?.filter((r: any) => r.status === 'rejected').length || 0 },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome, {user?.full_name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        {user?.is_demo_account && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2 text-sm text-amber-700">
            🔬 Demo Account — Sample Data
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Patients" value={stats.total_patients || 0}
          color="bg-primary-500" href="/patients" />
        <StatCard icon={ClipboardList} label="ANC Visits" value={stats.total_anc_visits || 0}
          color="bg-secondary-500" href="/anc" />
        <StatCard icon={Shield} label="HRP Flagged" value={stats.risk_flagged || 0}
          color="bg-red-500" href="/screening" />
        <StatCard icon={ArrowRightCircle} label="Referrals" value={stats.total_referrals || 0}
          color="bg-purple-500" href="/referrals" />
        <StatCard icon={Clock} label="Pending Review" value={stats.pending_referrals || 0}
          color="bg-amber-500" href="/referrals?status=submitted" />
        <StatCard icon={CheckCircle} label="Completed" value={stats.completed_referrals || 0}
          color="bg-green-500" href="/referrals?status=completed" />
        <StatCard icon={Calendar} label="Pending Follow-ups" value={stats.pending_followups || 0}
          color="bg-orange-500" href="/followups" />
        <StatCard icon={Bell} label="Notifications" value={stats.unread_notifications || 0}
          color="bg-blue-500" href="/notifications" />
      </div>

      {/* Quick Actions */}
      {(user?.role === 'anm' || user?.role === 'asha' || user?.role === 'super_admin' || user?.role === 'district_admin') && (
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Link href="/patients/register" className="flex flex-col items-center gap-2 p-4 bg-primary-50 rounded-xl hover:bg-primary-100 transition-colors">
              <UserPlus className="w-8 h-8 text-primary-500" />
              <span className="text-sm font-medium text-primary-700">Register Patient</span>
            </Link>
            <Link href="/anc/new" className="flex flex-col items-center gap-2 p-4 bg-secondary-50 rounded-xl hover:bg-secondary-100 transition-colors">
              <ClipboardList className="w-8 h-8 text-secondary-500" />
              <span className="text-sm font-medium text-secondary-700">Add ANC Visit</span>
            </Link>
            <Link href="/screening" className="flex flex-col items-center gap-2 p-4 bg-red-50 rounded-xl hover:bg-red-100 transition-colors">
              <Shield className="w-8 h-8 text-red-500" />
              <span className="text-sm font-medium text-red-700">HRP Screening</span>
            </Link>
            <Link href="/referrals/new" className="flex flex-col items-center gap-2 p-4 bg-purple-50 rounded-xl hover:bg-purple-100 transition-colors">
              <ArrowRightCircle className="w-8 h-8 text-purple-500" />
              <span className="text-sm font-medium text-purple-700">Create Referral</span>
            </Link>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Monthly Registrations */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Monthly Registrations</h2>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="registrations" stroke="#1E5AA8" strokeWidth={2} dot={{ fill: '#1E5AA8' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Referral Status */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Referral Status Distribution</h2>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={referralStatusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                dataKey="value" label={({ name, value }) => value > 0 ? `${name}: ${value}` : ''}>
                {referralStatusData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Patients */}
      {recentPatients.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Patients</h2>
            <Link href="/patients" className="text-sm text-primary-500 hover:text-primary-700 font-medium">View All →</Link>
          </div>
          <div className="space-y-3">
            {recentPatients.map((p: any) => (
              <Link key={p.id} href={`/patients/${p.id}`}
                className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors group">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-semibold text-sm">
                    {p.full_name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 group-hover:text-primary-600">{p.full_name}</p>
                    <p className="text-xs text-gray-500">{p.patient_id} · {p.village}</p>
                  </div>
                </div>
                <span className="text-xs text-gray-400">{p.registration_date}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <p className="text-xs text-blue-700">
          <strong>⚕️ Clinical Disclaimer:</strong> Matri-Setu is a clinical decision-support tool only. 
          All screening results, risk flags and referral recommendations require review by qualified healthcare professionals. 
          HRP screening rules are for demonstration purposes and must be verified against current government guidelines. 
          This platform does not diagnose patients or replace medical judgment.
        </p>
      </div>
    </div>
  );
}
