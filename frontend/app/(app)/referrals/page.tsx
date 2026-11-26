'use client';

import { useState, useEffect } from 'react';
import { referralsAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ArrowRightCircle, Plus, Filter, Eye, CheckCircle, XCircle } from 'lucide-react';
import Link from 'next/link';

const STATUS_BADGE: Record<string, string> = {
  draft: 'badge-info', submitted: 'badge-warning', under_review: 'badge-warning',
  approved: 'badge-success', rejected: 'badge-critical',
  accepted_by_facility: 'badge-success', patient_arrived: 'badge-success',
  completed: 'badge-success', cancelled: 'badge-info',
};
const URGENCY_BADGE: Record<string, string> = {
  routine: 'badge-info', urgent: 'badge-high', emergency: 'badge-critical',
};

export default function ReferralsPage() {
  const { user } = useAuth();
  const [referrals, setReferrals] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchReferrals = async () => {
    setLoading(true);
    try {
      const data = await referralsAPI.list({ status: statusFilter || undefined });
      setReferrals(data.referrals);
      setTotal(data.total);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { fetchReferrals(); }, [statusFilter]);

  const canCreate = ['anm', 'medical_officer', 'district_admin', 'super_admin'].includes(user?.role || '');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ArrowRightCircle className="w-6 h-6 text-primary-500" /> Referrals
          </h1>
          <p className="text-sm text-gray-500 mt-1">{total} referrals</p>
        </div>
        {canCreate && (
          <Link href="/referrals/new" className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create Referral
          </Link>
        )}
      </div>

      <div className="card flex gap-3 items-center flex-wrap">
        <Filter className="w-4 h-4 text-gray-400" />
        {['', 'submitted', 'under_review', 'approved', 'rejected', 'completed', 'cancelled'].map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${statusFilter === s ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {s === '' ? 'All' : s.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Referral ID</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Patient</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Destination</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Urgency</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? <tr><td colSpan={7} className="text-center py-12 text-gray-400">Loading...</td></tr> :
               referrals.length === 0 ? <tr><td colSpan={7} className="text-center py-12 text-gray-400">No referrals found</td></tr> :
               referrals.map(r => (
                <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-primary-600 text-xs">{r.referral_id}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{r.patient_name}</p>
                    <p className="text-xs text-gray-500">{r.patient_village} · {r.patient_age} yrs</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs">{r.destination_facility_name}</td>
                  <td className="px-4 py-3"><span className={URGENCY_BADGE[r.urgency]}>{r.urgency}</span></td>
                  <td className="px-4 py-3"><span className={STATUS_BADGE[r.status]}>{r.status.replace(/_/g, ' ')}</span></td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{r.created_at?.split('T')[0]}</td>
                  <td className="px-4 py-3">
                    <Link href={`/referrals/${r.id}`} className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded">
                      <Eye className="w-4 h-4" />
                    </Link>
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
