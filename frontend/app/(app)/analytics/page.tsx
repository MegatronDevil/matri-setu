'use client';

import React, { useState, useEffect } from 'react';
import { dashboardAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { BarChart3, Download, TrendingUp, Users, ArrowRightCircle, Shield, Building2 } from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const COLORS = ['#1E5AA8', '#159A91', '#E87575', '#F59E0B', '#10B981', '#6366F1'];

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<any>(null);
  const [referralData, setReferralData] = useState<any>(null);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardAPI.summary(),
      dashboardAPI.referrals(),
      dashboardAPI.facilities()
    ]).then(([s, r, f]) => {
      setSummary(s);
      setReferralData(r);
      setFacilities(f);
    }).finally(() => setLoading(false));
  }, []);

  const handleExportCSV = () => {
    if (!facilities) return;
    const header = "Facility,Type,Referrals Received,Referrals Completed,Completion Rate %\n";
    const rows = facilities.map(f => `"${f.name}","${f.type}",${f.referrals_received},${f.referrals_completed},${f.completion_rate}`).join("\n");
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `matri_setu_district_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (loading) {
    return <div className="text-center py-20 text-gray-400">Loading district analytics...</div>;
  }

  const stats = summary?.stats || {};
  const monthly = summary?.monthly_registrations || [];

  const facilityChartData = facilities.map(f => ({
    name: f.name.replace('Hospital', 'Hosp.').replace('District', 'Dist.'),
    Received: f.referrals_received,
    Completed: f.referrals_completed
  }));

  const referralStatusPie = referralData ? Object.entries(referralData.status_distribution || {}).map(([name, value]) => ({
    name: name.replace(/_/g, ' '),
    value
  })) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-primary-500" /> District Maternal Health Analytics
          </h1>
          <p className="text-sm text-gray-500">Real-time indicators across Chamoli & Pithoragarh districts</p>
        </div>

        <button
          onClick={handleExportCSV}
          className="btn-outline flex items-center gap-1.5 text-xs py-2 px-3"
        >
          <Download className="w-4 h-4" /> Export CSV Report
        </button>
      </div>

      {/* Top High-Level Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card space-y-1">
          <p className="text-xs text-gray-500">Total Pregnancies Registered</p>
          <p className="text-2xl font-bold text-gray-900">{stats.total_patients || 0}</p>
          <span className="text-[10px] text-green-600 font-medium">Active Antenatal Cohort</span>
        </div>
        <div className="card space-y-1">
          <p className="text-xs text-gray-500">HRP Cases Flagged</p>
          <p className="text-2xl font-bold text-red-600">{stats.risk_flagged || 0}</p>
          <span className="text-[10px] text-red-500 font-medium">Demonstration Rules</span>
        </div>
        <div className="card space-y-1">
          <p className="text-xs text-gray-500">Total Referrals Generated</p>
          <p className="text-2xl font-bold text-primary-600">{stats.total_referrals || 0}</p>
          <span className="text-[10px] text-primary-500 font-medium">{stats.completed_referrals || 0} Reached Care</span>
        </div>
        <div className="card space-y-1">
          <p className="text-xs text-gray-500">Referral Completion Rate</p>
          <p className="text-2xl font-bold text-secondary-600">{stats.referral_completion_rate || 0}%</p>
          <span className="text-[10px] text-gray-400">Target: ≥85%</span>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trend */}
        <div className="card">
          <h3 className="font-bold text-sm text-gray-900 mb-4">6-Month Registration Trend</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="registrations" stroke="#1E5AA8" strokeWidth={3} dot={{ r: 4, fill: '#1E5AA8' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Facility Referrals Received vs Completed */}
        <div className="card">
          <h3 className="font-bold text-sm text-gray-900 mb-4">Facility Referral Inflow & Completion</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={facilityChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Received" fill="#1E5AA8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Completed" fill="#159A91" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Facility Performance Table */}
      <div className="card p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-gray-900">Facility-wise Referral Performance</h3>
          <span className="text-xs text-gray-400">Live Database Values</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-600 text-xs">
              <tr>
                <th className="text-left px-5 py-3 font-semibold">Facility Name</th>
                <th className="text-left px-5 py-3 font-semibold">Type</th>
                <th className="text-center px-5 py-3 font-semibold">Referrals Inflow</th>
                <th className="text-center px-5 py-3 font-semibold">Completed Care</th>
                <th className="text-center px-5 py-3 font-semibold">Completion %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {facilities.map((fac) => (
                <tr key={fac.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-900">{fac.name}</td>
                  <td className="px-5 py-3 text-xs text-gray-500">{fac.type}</td>
                  <td className="px-5 py-3 text-center font-bold text-primary-600">{fac.referrals_received}</td>
                  <td className="px-5 py-3 text-center font-bold text-secondary-600">{fac.referrals_completed}</td>
                  <td className="px-5 py-3 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      fac.completion_rate >= 80 ? 'bg-green-100 text-green-800' :
                      fac.completion_rate >= 50 ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {fac.completion_rate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
