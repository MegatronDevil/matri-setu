'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { patientsAPI, facilitiesAPI, usersAPI } from '@/lib/api';
import { User, MapPin, Phone, Calendar, Baby, ChevronLeft, Save, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function RegisterPatient() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [districts, setDistricts] = useState<any[]>([]);
  const [blocks, setBlocks] = useState<any[]>([]);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [ashaWorkers, setAshaWorkers] = useState<any[]>([]);

  const [form, setForm] = useState({
    full_name: '', age: '', contact_number: '',
    emergency_contact_name: '', emergency_contact_number: '',
    address: '', village: '', block_id: '', district_id: '',
    registration_date: new Date().toISOString().split('T')[0],
    lmp: '', edd: '', gravida: '1', parity: '0',
    previous_pregnancy_history: '',
    assigned_asha_id: '', facility_id: '',
    consent_given: false, consent_date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    facilitiesAPI.districts().then(setDistricts);
    facilitiesAPI.list().then(setFacilities);
    usersAPI.list({ role: 'asha' }).then(setAshaWorkers).catch(() => {});
    if (user?.district_id) {
      setForm(f => ({ ...f, district_id: user.district_id! }));
      facilitiesAPI.blocks(user.district_id).then(setBlocks);
    }
    if (user?.facility_id) {
      setForm(f => ({ ...f, facility_id: user.facility_id! }));
    }
  }, [user]);

  const handleDistrictChange = (districtId: string) => {
    setForm(f => ({ ...f, district_id: districtId, block_id: '' }));
    if (districtId) facilitiesAPI.blocks(districtId).then(setBlocks);
  };

  // Auto-calculate EDD from LMP
  const handleLMPChange = (lmp: string) => {
    const edd = lmp ? new Date(new Date(lmp).getTime() + 280 * 24 * 60 * 60 * 1000)
      .toISOString().split('T')[0] : '';
    setForm(f => ({ ...f, lmp, edd }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name) return setError('Patient name is required');
    if (!form.registration_date) return setError('Registration date is required');
    if (!form.consent_given) return setError('Patient consent is required to register');

    setLoading(true);
    setError('');
    try {
      const payload = {
        ...form,
        age: form.age ? parseInt(form.age) : undefined,
        gravida: parseInt(form.gravida),
        parity: parseInt(form.parity),
        district_id: form.district_id || undefined,
        block_id: form.block_id || undefined,
        facility_id: form.facility_id || user?.facility_id || undefined,
        assigned_anm_id: user?.role === 'anm' ? user.id : undefined,
        assigned_asha_id: form.assigned_asha_id || undefined,
        lmp: form.lmp || undefined,
        edd: form.edd || undefined,
      };
      const result = await patientsAPI.create(payload);
      setSuccess(`Patient registered successfully! Patient ID: ${result.patient_id}`);
      setTimeout(() => router.push(`/patients/${result.id}`), 2000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to register patient');
    } finally {
      setLoading(false);
    }
  };

  const Field = ({ label, required, children }: any) => (
    <div>
      <label className="label">{label}{required && <span className="text-red-500 ml-1">*</span>}</label>
      {children}
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/patients" className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Register New Patient</h1>
          <p className="text-sm text-gray-500">Complete pregnancy registration form</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-green-700 text-sm font-medium">✓ {success}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <User className="w-5 h-5 text-primary-500" />
            <h2 className="text-lg font-semibold text-gray-900">Personal Information</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <input className="input" value={form.full_name}
                onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
                placeholder="Patient's full name" />
            </Field>
            <Field label="Age (years)">
              <input className="input" type="number" value={form.age}
                onChange={e => setForm(f => ({ ...f, age: e.target.value }))}
                placeholder="Age in years" min="10" max="60" />
            </Field>
            <Field label="Contact Number">
              <input className="input" value={form.contact_number}
                onChange={e => setForm(f => ({ ...f, contact_number: e.target.value }))}
                placeholder="Mobile number" maxLength={15} />
            </Field>
            <Field label="Emergency Contact Name">
              <input className="input" value={form.emergency_contact_name}
                onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value }))}
                placeholder="Emergency contact name" />
            </Field>
            <Field label="Emergency Contact Number">
              <input className="input" value={form.emergency_contact_number}
                onChange={e => setForm(f => ({ ...f, emergency_contact_number: e.target.value }))}
                placeholder="Emergency contact number" />
            </Field>
          </div>
        </div>

        {/* Address */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-5 h-5 text-primary-500" />
            <h2 className="text-lg font-semibold text-gray-900">Address</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Village">
              <input className="input" value={form.village}
                onChange={e => setForm(f => ({ ...f, village: e.target.value }))}
                placeholder="Village name" />
            </Field>
            <Field label="District">
              <select className="input" value={form.district_id}
                onChange={e => handleDistrictChange(e.target.value)}>
                <option value="">Select District</option>
                {districts.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </Field>
            <Field label="Block">
              <select className="input" value={form.block_id}
                onChange={e => setForm(f => ({ ...f, block_id: e.target.value }))}>
                <option value="">Select Block</option>
                {blocks.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <div className="md:col-span-2">
              <Field label="Full Address">
                <textarea className="input h-20" value={form.address}
                  onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                  placeholder="House number, street, landmark..." />
              </Field>
            </div>
          </div>
        </div>

        {/* Pregnancy Details */}
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Baby className="w-5 h-5 text-primary-500" />
            <h2 className="text-lg font-semibold text-gray-900">Pregnancy Details</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Registration Date" required>
              <input className="input" type="date" value={form.registration_date}
                onChange={e => setForm(f => ({ ...f, registration_date: e.target.value }))} />
            </Field>
            <Field label="Last Menstrual Period (LMP)">
              <input className="input" type="date" value={form.lmp}
                onChange={e => handleLMPChange(e.target.value)} />
            </Field>
            <Field label="Expected Date of Delivery (EDD)">
              <input className="input" type="date" value={form.edd}
                onChange={e => setForm(f => ({ ...f, edd: e.target.value }))} />
            </Field>
            <Field label="Gravida (Total Pregnancies)">
              <input className="input" type="number" value={form.gravida} min="1"
                onChange={e => setForm(f => ({ ...f, gravida: e.target.value }))} />
            </Field>
            <Field label="Parity (Previous Deliveries)">
              <input className="input" type="number" value={form.parity} min="0"
                onChange={e => setForm(f => ({ ...f, parity: e.target.value }))} />
            </Field>
            <div className="md:col-span-2">
              <Field label="Previous Pregnancy History">
                <textarea className="input h-24" value={form.previous_pregnancy_history}
                  onChange={e => setForm(f => ({ ...f, previous_pregnancy_history: e.target.value }))}
                  placeholder="Previous complications, C-section history, pregnancy losses, etc." />
              </Field>
            </div>
          </div>
        </div>

        {/* Assignment */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Assignment & Care</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Assigned ASHA Worker">
              <select className="input" value={form.assigned_asha_id}
                onChange={e => setForm(f => ({ ...f, assigned_asha_id: e.target.value }))}>
                <option value="">Select ASHA Worker</option>
                {ashaWorkers.map((u: any) => <option key={u.id} value={u.id}>{u.full_name}</option>)}
              </select>
            </Field>
            <Field label="Healthcare Facility">
              <select className="input" value={form.facility_id}
                onChange={e => setForm(f => ({ ...f, facility_id: e.target.value }))}>
                <option value="">Select Facility</option>
                {facilities.map((f: any) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </Field>
          </div>
        </div>

        {/* Consent */}
        <div className="card bg-amber-50 border-amber-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Patient Consent</h2>
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" className="mt-1 w-4 h-4 accent-primary-500" checked={form.consent_given}
              onChange={e => setForm(f => ({ ...f, consent_given: e.target.checked }))} />
            <div>
              <span className="text-sm font-medium text-gray-900">
                Patient has given informed consent for registration and data collection
              </span>
              <p className="text-xs text-gray-500 mt-1">
                The patient or their guardian has been informed about the purpose of data collection
                and has agreed to registration in the Matri-Setu system.
              </p>
            </div>
          </label>
        </div>

        {/* Submit */}
        <div className="flex gap-3 justify-end">
          <Link href="/patients" className="btn-outline">Cancel</Link>
          <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2 min-w-32">
            {loading ? (
              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
            ) : <Save className="w-4 h-4" />}
            {loading ? 'Registering...' : 'Register Patient'}
          </button>
        </div>
      </form>
    </div>
  );
}
