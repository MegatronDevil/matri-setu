'use client';

import React, { useState, useEffect } from 'react';
import { followupsAPI, patientsAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Calendar, Plus, CheckCircle2, AlertCircle, Clock, Check, Eye } from 'lucide-react';
import Link from 'next/link';

export default function FollowUpsPage() {
  const { user } = useAuth();
  const [followups, setFollowups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [completeModal, setCompleteModal] = useState<any>(null);
  const [completionNotes, setCompletionNotes] = useState('');

  const fetchFollowups = async () => {
    setLoading(true);
    try {
      const data = await followupsAPI.list({ status: filter || undefined });
      setFollowups(data);
    } catch (e) {
      //
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowups();
  }, [filter]);

  const handleMarkComplete = async () => {
    if (!completeModal) return;
    try {
      await followupsAPI.update(completeModal.id, {
        status: 'completed',
        completion_notes: completionNotes,
        completed_date: new Date().toISOString().split('T')[0]
      });
      setCompleteModal(null);
      setCompletionNotes('');
      fetchFollowups();
    } catch (e) {
      alert('Failed to update follow-up');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed': return 'badge-success';
      case 'overdue': return 'badge-critical';
      case 'in_progress': return 'badge-warning';
      default: return 'badge-info';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Calendar className="w-6 h-6 text-primary-500" /> Patient Follow-Ups
          </h1>
          <p className="text-sm text-gray-500">Monitor and fulfill post-referral and routine care checkups</p>
        </div>
      </div>

      {/* Filter pills */}
      <div className="card p-3 flex items-center gap-2 flex-wrap">
        {['', 'pending', 'overdue', 'completed'].map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
              filter === st ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {st === '' ? 'All Statuses' : st}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Follow-up ID</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Patient</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Due Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Assigned To</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-400">Loading follow-ups...</td>
                </tr>
              ) : followups.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-400">No follow-ups found.</td>
                </tr>
              ) : (
                followups.map((f) => (
                  <tr key={f.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono font-medium text-primary-600 text-xs">{f.followup_id}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900">{f.patient_name || 'Patient'}</td>
                    <td className="px-4 py-3 text-gray-600">{f.followup_date}</td>
                    <td className="px-4 py-3 text-xs capitalize text-gray-500">{f.followup_type?.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3 text-xs text-gray-700">{f.assigned_to_name || 'ASHA Worker'}</td>
                    <td className="px-4 py-3">
                      <span className={getStatusBadge(f.status)}>
                        {f.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/patients/${f.patient_id}`}
                          className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded"
                          title="View Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        {f.status !== 'completed' && (
                          <button
                            onClick={() => {
                              setCompleteModal(f);
                              setCompletionNotes('');
                            }}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded font-medium text-xs flex items-center gap-1"
                            title="Mark as Completed"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Completion Modal */}
      {completeModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">Complete Follow-up: {completeModal.followup_id}</h3>
            <p className="text-xs text-gray-500">Record home visit or health check observations for {completeModal.patient_name}</p>
            <div className="space-y-3">
              <div>
                <label className="label">Completion Observations & Notes</label>
                <textarea
                  className="input h-24"
                  placeholder="Patient visited at home. Vitals stable, took iron supplements, no alarm symptoms..."
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setCompleteModal(null)} className="btn-outline">Cancel</button>
                <button onClick={handleMarkComplete} className="btn-primary">Mark Completed</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
