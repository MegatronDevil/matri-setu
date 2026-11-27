'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { referralsAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { QRCodeSVG } from 'qrcode.react';
import { ChevronLeft, Download, Printer, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

const STATUS_TRANSITIONS: Record<string, string[]> = {
  submitted: ['under_review', 'rejected', 'cancelled'],
  under_review: ['approved', 'rejected'],
  approved: ['accepted_by_facility', 'cancelled'],
  accepted_by_facility: ['patient_arrived'],
  patient_arrived: ['completed'],
};

const STATUS_LABELS: Record<string, string> = {
  submitted: 'Submitted', under_review: 'Under Review', approved: 'Approved',
  rejected: 'Rejected', accepted_by_facility: 'Accepted by Facility',
  patient_arrived: 'Patient Arrived', completed: 'Completed', cancelled: 'Cancelled', draft: 'Draft',
};

export default function ReferralDetail() {
  const params = useParams();
  const id = params.id as string;
  const { user } = useAuth();
  const [referral, setReferral] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [notes, setNotes] = useState('');
  const [showUpdate, setShowUpdate] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    referralsAPI.get(id).then(setReferral).finally(() => setLoading(false));
  }, [id]);

  const handleStatusUpdate = async (newStatus: string) => {
    setUpdating(true);
    try {
      const updated = await referralsAPI.updateStatus(id, { status: newStatus, notes });
      setReferral(updated);
      setNotes('');
      setShowUpdate(false);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handlePrint = () => window.print();

  if (loading) return <div className="flex items-center justify-center min-h-96"><div className="animate-spin w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full"></div></div>;
  if (!referral) return <div className="card text-center py-12 text-gray-500">Referral not found</div>;

  const allowedTransitions = STATUS_TRANSITIONS[referral.status] || [];
  const canApprove = ['medical_officer', 'district_admin', 'super_admin'].includes(user?.role || '');
  const canFacilityUpdate = ['facility', 'medical_officer', 'district_admin', 'super_admin'].includes(user?.role || '');

  const getStatusColor = (status: string) => {
    const map: Record<string, string> = {
      submitted: 'bg-yellow-100 text-yellow-800', under_review: 'bg-blue-100 text-blue-800',
      approved: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-800',
      accepted_by_facility: 'bg-teal-100 text-teal-800', patient_arrived: 'bg-purple-100 text-purple-800',
      completed: 'bg-green-100 text-green-800', cancelled: 'bg-gray-100 text-gray-800',
    };
    return map[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between no-print">
        <div className="flex items-center gap-4">
          <Link href="/referrals" className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Referral Details</h1>
            <p className="text-sm text-gray-500 font-mono">{referral.referral_id}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handlePrint} className="btn-outline flex items-center gap-2 text-sm">
            <Printer className="w-4 h-4" /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* Referral Document (printable) */}
      <div ref={printRef} className="card" id="referral-document">
        {/* Header */}
        <div className="border-b border-gray-200 pb-6 mb-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 bg-primary-500 rounded-xl flex items-center justify-center text-white font-bold text-lg">M</div>
                <div>
                  <h2 className="text-xl font-bold text-primary-600">MATRI-SETU</h2>
                  <p className="text-xs text-gray-500">Maternal Healthcare Coordination Platform</p>
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-lg font-bold text-gray-900">E-REFERRAL DOCUMENT</h3>
                <p className="text-sm text-gray-500">Government of Uttarakhand – Health Department</p>
              </div>
            </div>
            <div className="text-right">
              <div className="p-3 border-2 border-gray-200 rounded-xl mb-2">
                <QRCodeSVG value={referral.qr_code_data || referral.referral_id} size={100} />
              </div>
              <p className="text-xs text-gray-500">Scan for verification</p>
              <p className="text-xs text-gray-400 mt-0.5">(Referral ID only – no PHI)</p>
            </div>
          </div>

          {/* Status bar */}
          <div className="flex items-center gap-4 mt-4 p-3 bg-gray-50 rounded-lg">
            <div>
              <p className="text-xs text-gray-500">Referral ID</p>
              <p className="font-mono font-bold text-primary-600">{referral.referral_id}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Status</p>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(referral.status)}`}>
                {STATUS_LABELS[referral.status]}
              </span>
            </div>
            <div>
              <p className="text-xs text-gray-500">Urgency</p>
              <span className={`font-medium text-sm ${referral.urgency === 'emergency' ? 'text-red-600' : referral.urgency === 'urgent' ? 'text-orange-600' : 'text-gray-600'}`}>
                {referral.urgency?.toUpperCase()}
              </span>
            </div>
            <div>
              <p className="text-xs text-gray-500">Date</p>
              <p className="text-sm font-medium">{referral.created_at?.split('T')[0]}</p>
            </div>
          </div>
        </div>

        {/* Patient Details */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div>
            <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Patient Information</h4>
            <dl className="space-y-2 text-sm">
              <div className="flex gap-2"><dt className="text-gray-500 w-24">Name:</dt><dd className="font-medium">{referral.patient_name}</dd></div>
              <div className="flex gap-2"><dt className="text-gray-500 w-24">Age:</dt><dd className="font-medium">{referral.patient_age} years</dd></div>
              <div className="flex gap-2"><dt className="text-gray-500 w-24">Village:</dt><dd className="font-medium">{referral.patient_village}</dd></div>
            </dl>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Facility Information</h4>
            <dl className="space-y-2 text-sm">
              <div className="flex gap-2"><dt className="text-gray-500 w-24">Referring:</dt><dd className="font-medium">{referral.referring_facility_name || '—'}</dd></div>
              <div className="flex gap-2"><dt className="text-gray-500 w-24">To:</dt><dd className="font-medium">{referral.destination_facility_name}</dd></div>
              <div className="flex gap-2"><dt className="text-gray-500 w-24">Contact:</dt><dd className="font-medium">{referral.destination_facility_contact || '—'}</dd></div>
              <div className="flex gap-2"><dt className="text-gray-500 w-24">Referred by:</dt><dd className="font-medium">{referral.created_by_name}</dd></div>
            </dl>
          </div>
        </div>

        {/* Risk Flags */}
        {referral.flags?.length > 0 && (
          <div className="mb-6">
            <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">HRP Screening Indicators</h4>
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-xs text-red-700 mb-2 font-medium">DEMO ASSESSMENT – Requires Medical Verification</p>
              <div className="space-y-1">
                {referral.flags.map((f: any, i: number) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <span className="font-medium">{f.name}</span>
                    <span className={`badge-${f.severity} text-xs`}>{f.severity}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Reason */}
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">Reason for Referral</h4>
          <p className="text-sm text-gray-700 p-3 bg-gray-50 rounded-lg">{referral.referral_reason}</p>
        </div>

        {referral.clinical_notes && (
          <div className="mb-6">
            <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">Clinical Notes</h4>
            <p className="text-sm text-gray-700 p-3 bg-gray-50 rounded-lg">{referral.clinical_notes}</p>
          </div>
        )}

        {/* Medical Officer Review */}
        {referral.review_notes && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Medical Officer Review</h4>
            <p className="text-sm text-gray-700">{referral.review_notes}</p>
            <p className="text-xs text-gray-500 mt-2">By: {referral.reviewed_by_name} · {referral.reviewed_at?.split('T')[0]}</p>
          </div>
        )}

        {/* Disclaimer */}
        <div className="border-t border-gray-200 pt-4 mt-4">
          <p className="text-xs text-gray-400 leading-relaxed">
            DISCLAIMER: This referral document was generated by the Matri-Setu maternal healthcare coordination system. 
            Matri-Setu is a clinical decision-support and coordination tool. It does not independently diagnose patients 
            or replace clinical judgment. All clinical decisions must be made by qualified medical professionals. 
            HRP screening indicators are demonstration-only and require medical verification. This system is not 
            officially certified or approved by any government regulatory authority.
          </p>
        </div>
      </div>

      {/* Status Update Actions */}
      {allowedTransitions.length > 0 && (canApprove || canFacilityUpdate) && (
        <div className="card no-print">
          <h3 className="font-semibold text-gray-900 mb-4">Update Referral Status</h3>
          
          {showUpdate ? (
            <div className="space-y-3">
              <div>
                <label className="label">Review Notes / Reason</label>
                <textarea className="input h-20" value={notes} onChange={e => setNotes(e.target.value)}
                  placeholder="Add notes for this status update..." />
              </div>
              <div className="flex gap-2 flex-wrap">
                {allowedTransitions.map(newStatus => (
                  <button key={newStatus} disabled={updating}
                    onClick={() => handleStatusUpdate(newStatus)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      newStatus === 'approved' || newStatus === 'completed' ? 'bg-green-500 text-white hover:bg-green-600' :
                      newStatus === 'rejected' || newStatus === 'cancelled' ? 'bg-red-500 text-white hover:bg-red-600' :
                      'bg-primary-500 text-white hover:bg-primary-600'
                    } disabled:opacity-50`}>
                    {updating ? '...' : STATUS_LABELS[newStatus]}
                  </button>
                ))}
                <button onClick={() => setShowUpdate(false)} className="btn-outline text-sm">Cancel</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowUpdate(true)} className="btn-primary text-sm">Update Status</button>
          )}
        </div>
      )}
    </div>
  );
}
