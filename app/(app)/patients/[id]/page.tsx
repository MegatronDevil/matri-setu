'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { patientsAPI, ancAPI, screeningAPI, referralsAPI } from '@/lib/api';
import { User, MapPin, Phone, Calendar, Baby, AlertTriangle, ChevronLeft,
  ClipboardList, ArrowRightCircle, Shield, Plus } from 'lucide-react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

const RISK_BADGE: Record<string, { label: string; className: string; icon: any }> = {
  not_assessed: { label: 'Not Assessed', className: 'badge-info', icon: null },
  no_risk_identified: { label: 'No Risk Identified', className: 'badge-success', icon: null },
  risk_flagged: { label: 'Risk Flagged – Review Required', className: 'badge-critical', icon: AlertTriangle },
  incomplete: { label: 'Incomplete Assessment', className: 'badge-warning', icon: null },
  reviewed: { label: 'Reviewed', className: 'badge-success', icon: null },
};

export default function PatientProfile() {
  const params = useParams();
  const id = params.id as string;
  const [patient, setPatient] = useState<any>(null);
  const [visits, setVisits] = useState<any[]>([]);
  const [screenings, setScreenings] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      patientsAPI.get(id),
      ancAPI.list({ patient_id: id }),
      screeningAPI.getPatientScreenings(id),
      referralsAPI.list({ patient_id: id }),
    ]).then(([p, v, s, r]) => {
      setPatient(p);
      setVisits(v);
      setScreenings(s);
      setReferrals(r.referrals || []);
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="flex items-center justify-center min-h-96">
      <div className="animate-spin w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full"></div>
    </div>
  );

  if (!patient) return <div className="card text-center py-12 text-gray-500">Patient not found</div>;

  const latestScreening = screenings[0];
  const riskInfo = RISK_BADGE[latestScreening?.status || 'not_assessed'];

  const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'anc', label: `ANC Visits (${visits.length})` },
    { id: 'screening', label: `HRP Screening (${screenings.length})` },
    { id: 'referrals', label: `Referrals (${referrals.length})` },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link href="/patients" className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg mt-1">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-gray-900">{patient.full_name}</h1>
                {patient.is_demo_record && (
                  <span className="bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded">Demo Record</span>
                )}
              </div>
              <p className="text-gray-500 text-sm font-mono">{patient.patient_id}</p>
            </div>
            <span className={`${riskInfo.className} flex items-center gap-1`}>
              {riskInfo.icon && <riskInfo.icon className="w-3 h-3" />}
              {riskInfo.label}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <Link href={`/anc/new?patient_id=${patient.id}`} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Add ANC Visit
        </Link>
        <Link href={`/screening?patient_id=${patient.id}`} className="btn-secondary flex items-center gap-2 text-sm">
          <Shield className="w-4 h-4" /> Run Screening
        </Link>
        <Link href={`/referrals/new?patient_id=${patient.id}`} className="btn-outline flex items-center gap-2 text-sm">
          <ArrowRightCircle className="w-4 h-4" /> Create Referral
        </Link>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-6">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><User className="w-4 h-4 text-primary-500" /> Personal Details</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-gray-500">Age</dt><dd className="font-medium">{patient.age} years</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Contact</dt><dd className="font-medium">{patient.contact_number || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Emergency Contact</dt><dd className="font-medium">{patient.emergency_contact_name || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Village</dt><dd className="font-medium">{patient.village}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Block</dt><dd className="font-medium">{patient.block_name}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">District</dt><dd className="font-medium">{patient.district_name}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Consent</dt>
                <dd className={`font-medium ${patient.consent_given ? 'text-green-600' : 'text-red-500'}`}>
                  {patient.consent_given ? '✓ Given' : '✗ Not Given'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Baby className="w-4 h-4 text-primary-500" /> Pregnancy Details</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-gray-500">Registration</dt><dd className="font-medium">{patient.registration_date}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">LMP</dt><dd className="font-medium">{patient.lmp || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">EDD</dt><dd className="font-medium">{patient.edd || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Gestational Age</dt><dd className="font-medium">{patient.gestational_age || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Gravida</dt><dd className="font-medium">{patient.gravida}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Parity</dt><dd className="font-medium">{patient.parity}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">ANC Visits</dt><dd className="font-medium">{patient.anc_visits_count}</dd></div>
            </dl>
          </div>

          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Care Team</h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between"><dt className="text-gray-500">ASHA Worker</dt><dd className="font-medium">{patient.assigned_asha_name || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">ANM</dt><dd className="font-medium">{patient.assigned_anm_name || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Facility</dt><dd className="font-medium">{patient.facility_name || '—'}</dd></div>
            </dl>
          </div>

          {patient.previous_pregnancy_history && (
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-3">Previous Pregnancy History</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{patient.previous_pregnancy_history}</p>
            </div>
          )}
        </div>
      )}

      {/* ANC Tab */}
      {activeTab === 'anc' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link href={`/anc/new?patient_id=${patient.id}`} className="btn-primary flex items-center gap-2 text-sm">
              <Plus className="w-4 h-4" /> Add ANC Visit
            </Link>
          </div>
          {visits.length === 0 ? (
            <div className="card text-center py-8 text-gray-500">No ANC visits recorded yet</div>
          ) : (
            <div className="space-y-4">
              {visits.map((v: any, i) => (
                <div key={v.id} className="card border-l-4 border-primary-400">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="font-semibold text-gray-900">ANC Visit {v.visit_number}</span>
                      <span className="text-xs text-gray-400 ml-3 font-mono">{v.visit_id}</span>
                    </div>
                    <span className="text-sm text-gray-500">{v.visit_date}</span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    {v.bp_systolic && <div className="bg-gray-50 rounded p-2"><p className="text-xs text-gray-500">Blood Pressure</p><p className="font-medium">{v.bp_systolic}/{v.bp_diastolic} mmHg</p></div>}
                    {v.haemoglobin && <div className={`rounded p-2 ${parseFloat(v.haemoglobin) < 11 ? 'bg-red-50' : 'bg-gray-50'}`}><p className="text-xs text-gray-500">Haemoglobin</p><p className={`font-medium ${parseFloat(v.haemoglobin) < 11 ? 'text-red-600' : ''}`}>{v.haemoglobin} g/dL</p></div>}
                    {v.weight_kg && <div className="bg-gray-50 rounded p-2"><p className="text-xs text-gray-500">Weight</p><p className="font-medium">{v.weight_kg} kg</p></div>}
                    {v.gestational_age_weeks && <div className="bg-gray-50 rounded p-2"><p className="text-xs text-gray-500">Gestational Age</p><p className="font-medium">{v.gestational_age_weeks} weeks</p></div>}
                  </div>
                  {v.notes && <p className="text-sm text-gray-600 mt-3 border-t border-gray-100 pt-3">{v.notes}</p>}
                  <div className="flex gap-3 mt-2 text-xs text-gray-500">
                    {v.tt_given && <span className="text-green-600">✓ TT Given</span>}
                    {v.ifa_given && <span className="text-green-600">✓ IFA Given</span>}
                    {v.calcium_given && <span className="text-green-600">✓ Calcium Given</span>}
                  </div>
                  {v.next_followup_date && (
                    <p className="text-xs text-primary-600 mt-2">📅 Next follow-up: {v.next_followup_date}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Screening Tab */}
      {activeTab === 'screening' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link href={`/screening?patient_id=${patient.id}`} className="btn-secondary flex items-center gap-2 text-sm">
              <Shield className="w-4 h-4" /> Run New Assessment
            </Link>
          </div>
          {screenings.length === 0 ? (
            <div className="card text-center py-8 text-gray-500">No screening assessments yet</div>
          ) : (
            screenings.map((s: any) => (
              <div key={s.id} className={`card border-l-4 ${s.status === 'risk_flagged' ? 'border-red-400' : s.status === 'no_risk_identified' ? 'border-green-400' : 'border-yellow-400'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {s.status === 'risk_flagged' && <AlertTriangle className="w-5 h-5 text-red-500" />}
                    <div>
                      <p className="font-semibold text-gray-900 capitalize">{s.status.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-gray-500">{new Date(s.assessment_date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  {s.flags_count > 0 && (
                    <span className="badge-critical">{s.flags_count} risk factor(s)</span>
                  )}
                </div>

                {s.flags?.length > 0 && (
                  <div className="space-y-2 mt-3">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Flagged Factors (Demo Rules - Requires Medical Review)</p>
                    {s.flags.map((f: any, fi: number) => (
                      <div key={fi} className="flex items-start gap-2 bg-red-50 rounded p-2">
                        <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-gray-900">{f.name}</p>
                          <p className="text-xs text-gray-500">{f.flag_reason}</p>
                          <span className={`badge-${f.severity} text-xs mt-1 inline-block`}>{f.severity}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 p-2 bg-blue-50 rounded text-xs text-blue-700">
                  ⚕️ DEMO ASSESSMENT: Rules version {s.rules_version}. All flags require verification by qualified medical professionals.
                </div>

                {s.review_notes && (
                  <div className="mt-3 p-3 bg-green-50 rounded">
                    <p className="text-xs font-medium text-green-700">Medical Officer Review:</p>
                    <p className="text-sm text-gray-700 mt-1">{s.review_notes}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Referrals Tab */}
      {activeTab === 'referrals' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Link href={`/referrals/new?patient_id=${patient.id}`} className="btn-primary flex items-center gap-2 text-sm">
              <Plus className="w-4 h-4" /> Create Referral
            </Link>
          </div>
          {referrals.length === 0 ? (
            <div className="card text-center py-8 text-gray-500">No referrals for this patient</div>
          ) : (
            referrals.map((r: any) => (
              <div key={r.id} className="card">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="font-mono font-semibold text-gray-900">{r.referral_id}</span>
                    <span className={`ml-3 badge-${r.status === 'completed' ? 'success' : r.status === 'rejected' ? 'critical' : 'info'}`}>
                      {r.status.replace(/_/g, ' ')}
                    </span>
                    {r.urgency === 'urgent' && <span className="ml-2 badge-high">Urgent</span>}
                  </div>
                  <Link href={`/referrals/${r.id}`} className="text-sm text-primary-500 hover:text-primary-700">View Details →</Link>
                </div>
                <p className="text-sm text-gray-600">{r.referral_reason}</p>
                <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                  <span>To: {r.destination_facility_name}</span>
                  <span>By: {r.created_by_name}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
