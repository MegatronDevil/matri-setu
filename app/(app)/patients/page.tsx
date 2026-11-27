'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { patientsAPI, facilitiesAPI } from '@/lib/api';
import { Search, Filter, UserPlus, Eye, Edit, AlertTriangle, CheckCircle } from 'lucide-react';
import Link from 'next/link';

const RISK_BADGES: Record<string, { label: string; className: string }> = {
  not_assessed: { label: 'Not Assessed', className: 'badge-info' },
  no_risk_identified: { label: 'No Risk', className: 'badge-success' },
  risk_flagged: { label: 'Risk Flagged', className: 'badge-critical' },
  incomplete: { label: 'Incomplete', className: 'badge-warning' },
  reviewed: { label: 'Reviewed', className: 'badge-success' },
  pending: { label: 'Pending', className: 'badge-info' },
};

export default function PatientsPage() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const data = await patientsAPI.list({ search: search || undefined, page, limit: 20 });
      setPatients(data.patients);
      setTotal(data.total);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPatients(); }, [search, page]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patients</h1>
          <p className="text-sm text-gray-500 mt-1">{total} registered patients</p>
        </div>
        {(user?.role !== 'facility' && user?.role !== 'medical_officer') && (
          <Link href="/patients/register" className="btn-primary flex items-center gap-2">
            <UserPlus className="w-4 h-4" /> Register Patient
          </Link>
        )}
      </div>

      {/* Search */}
      <div className="card">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, patient ID or contact number..."
            className="input pl-10"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Patient</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">ID</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Age</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Village</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Registered</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">ANC Visits</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">HRP Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">Loading...</td></tr>
              ) : patients.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">No patients found</td></tr>
              ) : (
                patients.map(p => {
                  const badge = RISK_BADGES[p.risk_status] || RISK_BADGES.not_assessed;
                  return (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-semibold text-sm">
                            {p.full_name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{p.full_name}</p>
                            {p.is_demo_record && <span className="text-xs text-amber-500">Demo</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600 font-mono text-xs">{p.patient_id}</td>
                      <td className="px-4 py-3 text-gray-600">{p.age} yrs</td>
                      <td className="px-4 py-3 text-gray-600">{p.village}</td>
                      <td className="px-4 py-3 text-gray-600">{p.registration_date}</td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-gray-900">{p.anc_visits_count}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={badge.className}>{badge.label}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Link href={`/patients/${p.id}`} className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded">
                            <Eye className="w-4 h-4" />
                          </Link>
                          {user?.role !== 'asha' && (
                            <Link href={`/screening?patient_id=${p.id}`} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded">
                              <AlertTriangle className="w-4 h-4" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > 20 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
            <p className="text-sm text-gray-500">Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="btn-outline text-sm py-1 px-3 disabled:opacity-50">Previous</button>
              <button onClick={() => setPage(p => p + 1)} disabled={page * 20 >= total}
                className="btn-outline text-sm py-1 px-3 disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
