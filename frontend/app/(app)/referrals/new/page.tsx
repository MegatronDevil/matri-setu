'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { referralsAPI, patientsAPI, facilitiesAPI, screeningAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ArrowRightCircle, ChevronLeft, Save, AlertCircle, Building2 } from 'lucide-react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

function ReferralForm() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const prePatientId = searchParams.get('patient_id') || '';
  const preAssessmentId = searchParams.get('assessment_id') || '';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<any>(null);
  const [patients, setPatients] = useState<any[]>([]);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [screenings, setScreenings] = useState<any[]>([]);

  const [form, setForm] = useState({
    patient_id: prePatientId,
    assessment_id: preAssessmentId,
    destination_facility_id: '',
    referral_reason: '',
    clinical_notes: '',
    urgency: 'routine',
  });

  useEffect(() => {
    patientsAPI.list({ limit: 100 }).then(d => setPatients(d.patients));
    facilitiesAPI.list({ is_referral_center: true }).then(setFacilities);
  }, []);

  useEffect(() => {
    if (form.patient_id) {
      screeningAPI.getPatientScreenings(form.patient_id).then(setScreenings).catch(() => {});
    }
  }, [form.patient_id]);

  const f = (key: string, val: any) => setForm(prev => ({ ...prev, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patient_id) return setError('Please select a patient');
    if (!form.destination_facility_id) return setError('Please select destination facility');
    if (!form.referral_reason) return setError('Referral reason is required');

    setLoading(true); setError('');
    try {
      const result = await referralsAPI.create(form);
      setCreated(result);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create referral');
    } finally {
      setLoading(false);
    }
  };

  if (created) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="card bg-green-50 border-green-200 text-center py-8">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <ArrowRightCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Referral Created Successfully!</h2>
          <p className="text-gray-600">Referral ID: <span className="font-mono font-bold text-primary-600">{created.referral_id}</span></p>
          <p className="text-sm text-gray-500 mt-1">Status: {created.status}</p>
        </div>

        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Referral QR Code</h3>
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 border-2 border-gray-200 rounded-xl">
              <QRCodeSVG value={created.qr_code_data} size={200} />
            </div>
            <p className="text-xs text-gray-500 text-center max-w-sm">
              QR code encodes only the referral ID ({created.qr_code_data}). No patient health information is stored in the QR code.
            </p>
          </div>
        </div>

        <div className="flex gap-3 justify-center">
          <Link href={`/referrals/${created.id}`} className="btn-primary">View Full Referral</Link>
          <Link href="/referrals" className="btn-outline">View All Referrals</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/referrals" className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ArrowRightCircle className="w-6 h-6 text-primary-500" /> Create Referral
          </h1>
          <p className="text-sm text-gray-500">Generate e-referral for patient care</p>
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-red-500" /><p className="text-red-700 text-sm">{error}</p>
      </div>}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Patient & Assessment</h2>
          <div className="space-y-4">
            <div>
              <label className="label">Patient <span className="text-red-500">*</span></label>
              <select className="input" value={form.patient_id} onChange={e => f('patient_id', e.target.value)}>
                <option value="">Select patient...</option>
                {patients.map(p => <option key={p.id} value={p.id}>{p.full_name} ({p.patient_id})</option>)}
              </select>
            </div>
            {screenings.length > 0 && (
              <div>
                <label className="label">Link HRP Assessment (optional)</label>
                <select className="input" value={form.assessment_id} onChange={e => f('assessment_id', e.target.value)}>
                  <option value="">None</option>
                  {screenings.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {new Date(s.assessment_date).toLocaleDateString()} – {s.flags_count} flag(s) – {s.status}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Destination & Urgency</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Destination Facility <span className="text-red-500">*</span></label>
              <select className="input" value={form.destination_facility_id} onChange={e => f('destination_facility_id', e.target.value)}>
                <option value="">Select facility...</option>
                {facilities.map((f: any) => <option key={f.id} value={f.id}>{f.name} ({f.facility_type})</option>)}
              </select>
            </div>
            <div>
              <label className="label">Urgency Level <span className="text-red-500">*</span></label>
              <select className="input" value={form.urgency} onChange={e => f('urgency', e.target.value)}>
                <option value="routine">Routine</option>
                <option value="urgent">Urgent</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Clinical Information</h2>
          <div className="space-y-4">
            <div>
              <label className="label">Reason for Referral <span className="text-red-500">*</span></label>
              <textarea className="input h-24" value={form.referral_reason} onChange={e => f('referral_reason', e.target.value)}
                placeholder="State the primary reason(s) for referral, clinical indicators, and what specialist care is needed..." />
            </div>
            <div>
              <label className="label">Additional Clinical Notes</label>
              <textarea className="input h-24" value={form.clinical_notes} onChange={e => f('clinical_notes', e.target.value)}
                placeholder="Current medications, allergies, special instructions, clinical observations..." />
            </div>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <p className="text-xs text-blue-700">
            A unique referral ID and QR code will be generated. The QR code encodes only the referral ID — 
            no patient health information will be stored in the QR code.
          </p>
        </div>

        <div className="flex gap-3 justify-end">
          <Link href="/referrals" className="btn-outline">Cancel</Link>
          <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2 min-w-36">
            {loading ? <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" /> : <Save className="w-4 h-4" />}
            {loading ? 'Creating...' : 'Create Referral'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function NewReferralPage() {
  return <Suspense fallback={<div>Loading...</div>}><ReferralForm /></Suspense>;
}
