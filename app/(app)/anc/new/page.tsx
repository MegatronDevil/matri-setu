'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ancAPI, patientsAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { ClipboardList, ChevronLeft, Save, AlertCircle } from 'lucide-react';
import Link from 'next/link';

function ANCForm() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const prePatientId = searchParams.get('patient_id') || '';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);

  const [form, setForm] = useState({
    patient_id: prePatientId,
    visit_date: new Date().toISOString().split('T')[0],
    gestational_age_weeks: '', bp_systolic: '', bp_diastolic: '',
    pulse: '', temperature: '', weight_kg: '', height_cm: '',
    haemoglobin: '', blood_sugar_fasting: '', blood_sugar_postprandial: '',
    urine_albumin: 'Nil', urine_sugar: 'Nil',
    fetal_heart_rate: '', fundal_height_cm: '', fetal_presentation: '',
    oedema: 'Absent', symptoms: '', medical_conditions: '',
    previous_complications: '', examination_findings: '', notes: '',
    next_followup_date: '', tt_given: false, ifa_given: false, calcium_given: false,
  });

  useEffect(() => {
    patientsAPI.list({ limit: 100 }).then(d => setPatients(d.patients));
    if (prePatientId) {
      patientsAPI.get(prePatientId).then(setSelectedPatient).catch(() => {});
    }
  }, [prePatientId]);

  useEffect(() => {
    if (form.patient_id) {
      patientsAPI.get(form.patient_id).then(setSelectedPatient).catch(() => {});
    }
  }, [form.patient_id]);

  const f = (key: string, val: any) => setForm(prev => ({ ...prev, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patient_id) return setError('Please select a patient');
    if (!form.visit_date) return setError('Visit date is required');

    setLoading(true); setError('');
    try {
      const payload: any = { ...form };
      ['gestational_age_weeks','bp_systolic','bp_diastolic','pulse','fetal_heart_rate'].forEach(k => {
        if (payload[k]) payload[k] = parseInt(payload[k]); else delete payload[k];
      });
      ['temperature','weight_kg','height_cm','haemoglobin','blood_sugar_fasting','blood_sugar_postprandial','fundal_height_cm'].forEach(k => {
        if (payload[k]) payload[k] = parseFloat(payload[k]); else delete payload[k];
      });
      ['next_followup_date'].forEach(k => { if (!payload[k]) delete payload[k]; });

      const result = await ancAPI.create(payload);
      setSuccess(`ANC visit recorded! ID: ${result.visit_id}`);
      setTimeout(() => router.push(`/patients/${form.patient_id}`), 2000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save ANC visit');
    } finally {
      setLoading(false);
    }
  };

  const Field = ({ label, children, hint }: any) => (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/patients" className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-primary-500" /> Add ANC Visit
          </h1>
          <p className="text-sm text-gray-500">Record antenatal care visit details</p>
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-red-500" />
        <p className="text-red-700 text-sm">{error}</p>
      </div>}
      {success && <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <p className="text-green-700 text-sm font-medium">✓ {success}</p>
      </div>}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Patient Selection */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Patient & Visit Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Patient *">
              <select className="input" value={form.patient_id} onChange={e => f('patient_id', e.target.value)}>
                <option value="">Select patient...</option>
                {patients.map(p => <option key={p.id} value={p.id}>{p.full_name} ({p.patient_id})</option>)}
              </select>
            </Field>
            <Field label="Visit Date *">
              <input className="input" type="date" value={form.visit_date} onChange={e => f('visit_date', e.target.value)} />
            </Field>
            {selectedPatient && (
              <div className="md:col-span-2 bg-primary-50 rounded-lg p-3 text-sm">
                <p><strong>{selectedPatient.full_name}</strong> · {selectedPatient.patient_id} · {selectedPatient.village}</p>
                <p className="text-gray-600">Gestational age: {selectedPatient.gestational_age || 'N/A'} · LMP: {selectedPatient.lmp || 'N/A'} · EDD: {selectedPatient.edd || 'N/A'}</p>
              </div>
            )}
            <Field label="Gestational Age (weeks)" hint="Weeks of pregnancy at this visit">
              <input className="input" type="number" value={form.gestational_age_weeks} min="4" max="44"
                onChange={e => f('gestational_age_weeks', e.target.value)} placeholder="e.g., 28" />
            </Field>
          </div>
        </div>

        {/* Vitals */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Vital Signs</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Field label="BP Systolic (mmHg)">
              <input className="input" type="number" value={form.bp_systolic} onChange={e => f('bp_systolic', e.target.value)} placeholder="e.g., 120" />
            </Field>
            <Field label="BP Diastolic (mmHg)">
              <input className="input" type="number" value={form.bp_diastolic} onChange={e => f('bp_diastolic', e.target.value)} placeholder="e.g., 80" />
            </Field>
            <Field label="Pulse (bpm)">
              <input className="input" type="number" value={form.pulse} onChange={e => f('pulse', e.target.value)} placeholder="e.g., 78" />
            </Field>
            <Field label="Weight (kg)">
              <input className="input" type="number" step="0.1" value={form.weight_kg} onChange={e => f('weight_kg', e.target.value)} placeholder="e.g., 55.5" />
            </Field>
            <Field label="Height (cm)">
              <input className="input" type="number" step="0.1" value={form.height_cm} onChange={e => f('height_cm', e.target.value)} placeholder="e.g., 158" />
            </Field>
            <Field label="Temperature (°C)">
              <input className="input" type="number" step="0.1" value={form.temperature} onChange={e => f('temperature', e.target.value)} placeholder="e.g., 36.8" />
            </Field>
          </div>
        </div>

        {/* Lab Values */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Laboratory Values</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Field label="Haemoglobin (g/dL)" hint="Leave blank if not tested">
              <input className="input" type="number" step="0.1" value={form.haemoglobin} onChange={e => f('haemoglobin', e.target.value)} placeholder="e.g., 11.5" />
            </Field>
            <Field label="Blood Sugar Fasting (mg/dL)">
              <input className="input" type="number" value={form.blood_sugar_fasting} onChange={e => f('blood_sugar_fasting', e.target.value)} placeholder="e.g., 95" />
            </Field>
            <Field label="Blood Sugar PP (mg/dL)">
              <input className="input" type="number" value={form.blood_sugar_postprandial} onChange={e => f('blood_sugar_postprandial', e.target.value)} placeholder="e.g., 140" />
            </Field>
            <Field label="Urine Albumin">
              <select className="input" value={form.urine_albumin} onChange={e => f('urine_albumin', e.target.value)}>
                <option>Nil</option><option>Trace</option><option>+1</option><option>+2</option><option>+3</option><option>Not Tested</option>
              </select>
            </Field>
            <Field label="Urine Sugar">
              <select className="input" value={form.urine_sugar} onChange={e => f('urine_sugar', e.target.value)}>
                <option>Nil</option><option>Trace</option><option>+1</option><option>+2</option><option>Not Tested</option>
              </select>
            </Field>
          </div>
        </div>

        {/* Obstetric Exam */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Obstetric Examination</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Field label="Fetal Heart Rate (bpm)">
              <input className="input" type="number" value={form.fetal_heart_rate} onChange={e => f('fetal_heart_rate', e.target.value)} placeholder="e.g., 140" />
            </Field>
            <Field label="Fundal Height (cm)">
              <input className="input" type="number" step="0.5" value={form.fundal_height_cm} onChange={e => f('fundal_height_cm', e.target.value)} placeholder="e.g., 28" />
            </Field>
            <Field label="Fetal Presentation">
              <select className="input" value={form.fetal_presentation} onChange={e => f('fetal_presentation', e.target.value)}>
                <option value="">Not Assessed</option>
                <option>Cephalic</option><option>Breech</option><option>Transverse</option><option>Oblique</option>
              </select>
            </Field>
            <Field label="Oedema">
              <select className="input" value={form.oedema} onChange={e => f('oedema', e.target.value)}>
                <option>Absent</option><option>Pedal</option><option>Generalised</option><option>Not Assessed</option>
              </select>
            </Field>
          </div>
        </div>

        {/* Clinical Notes */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Clinical Notes</h2>
          <div className="space-y-4">
            <Field label="Symptoms / Complaints">
              <textarea className="input h-20" value={form.symptoms} onChange={e => f('symptoms', e.target.value)} placeholder="Patient-reported symptoms and complaints..." />
            </Field>
            <Field label="Medical Conditions">
              <textarea className="input h-20" value={form.medical_conditions} onChange={e => f('medical_conditions', e.target.value)} placeholder="Known medical conditions, comorbidities..." />
            </Field>
            <Field label="Examination Findings">
              <textarea className="input h-20" value={form.examination_findings} onChange={e => f('examination_findings', e.target.value)} placeholder="Clinical examination findings..." />
            </Field>
            <Field label="Healthcare Worker Notes">
              <textarea className="input h-20" value={form.notes} onChange={e => f('notes', e.target.value)} placeholder="Additional notes and observations..." />
            </Field>
          </div>
        </div>

        {/* Medications */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Medications & Supplements</h2>
          <div className="grid grid-cols-3 gap-4">
            {[['tt_given', 'TT Injection Given'], ['ifa_given', 'IFA Tablets Given'], ['calcium_given', 'Calcium Given']].map(([key, label]) => (
              <label key={key} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                <input type="checkbox" className="w-4 h-4 accent-primary-500"
                  checked={(form as any)[key]} onChange={e => f(key, e.target.checked)} />
                <span className="text-sm font-medium text-gray-700">{label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Next Visit */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Follow-up</h2>
          <Field label="Next Follow-up Date">
            <input className="input max-w-xs" type="date" value={form.next_followup_date} onChange={e => f('next_followup_date', e.target.value)} />
          </Field>
        </div>

        <div className="flex gap-3 justify-end">
          <Link href="/patients" className="btn-outline">Cancel</Link>
          <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2 min-w-32">
            {loading ? <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" /> : <Save className="w-4 h-4" />}
            {loading ? 'Saving...' : 'Save ANC Visit'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ANCNewPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ANCForm />
    </Suspense>
  );
}
