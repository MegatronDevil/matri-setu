'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ancAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ClipboardList, Plus, Search, Calendar, User, Eye, Activity } from 'lucide-react';

export default function ANCVisitsPage() {
  const { user } = useAuth();
  const [visits, setVisits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    ancAPI.list()
      .then(setVisits)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const canAdd = ['anm', 'medical_officer', 'super_admin'].includes(user?.role || '');

  const filteredVisits = visits.filter(v =>
    (v.visit_id || '').toLowerCase().includes(search.toLowerCase()) ||
    (v.recorded_by_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (v.patient_id || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-primary-500" /> Antenatal Care (ANC) Records
          </h1>
          <p className="text-sm text-gray-500">Track and log antenatal consultations and maternal vitals</p>
        </div>
        {canAdd && (
          <Link href="/anc/new" className="btn-primary flex items-center gap-1.5 text-sm">
            <Plus className="w-4 h-4" /> Add ANC Visit
          </Link>
        )}
      </div>

      {/* Search */}
      <div className="card p-3">
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by ANC Visit ID, Patient ID, or Worker..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Visit ID</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Visit #</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">BP (mmHg)</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Hb (g/dL)</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Weight</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Recorded By</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">Loading ANC visits...</td>
                </tr>
              ) : filteredVisits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">No visits recorded.</td>
                </tr>
              ) : (
                filteredVisits.map((v) => {
                  const isHbLow = v.haemoglobin && parseFloat(v.haemoglobin) < 11.0;
                  const isBPHigh = (v.bp_systolic && v.bp_systolic >= 140) || (v.bp_diastolic && v.bp_diastolic >= 90);

                  return (
                    <tr key={v.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-mono font-medium text-primary-600 text-xs">
                        {v.visit_id}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-800">
                          ANC {v.visit_number || '1'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{v.visit_date}</td>
                      <td className="px-4 py-3">
                        <span className={`font-medium ${isBPHigh ? 'text-red-600 font-bold' : 'text-gray-800'}`}>
                          {v.bp_systolic && v.bp_diastolic ? `${v.bp_systolic}/${v.bp_diastolic}` : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-medium ${isHbLow ? 'text-red-600 font-bold' : 'text-gray-800'}`}>
                          {v.haemoglobin ? `${v.haemoglobin}` : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{v.weight_kg ? `${v.weight_kg} kg` : '—'}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">{v.recorded_by_name || 'Frontline Worker'}</td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/patients/${v.patient_id}`}
                          className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded"
                          title="View Patient Record"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
