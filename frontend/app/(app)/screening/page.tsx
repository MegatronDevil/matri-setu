'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { patientsAPI, screeningAPI } from '@/lib/api';
import { Shield, AlertTriangle, CheckCircle, Info, ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function ScreeningPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prePatientId = searchParams.get('patient_id') || '';
  
  const [patients, setPatients] = useState<any[]>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [selectedPatient, setSelectedPatient] = useState(prePatientId);
  const [selectedVisit, setSelectedVisit] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [rules, setRules] = useState<any>(null);

  useEffect(() => {
    screeningAPI.getRules().then(setRules);
    patientsAPI.list({ limit: 50 }).then(d => setPatients(d.patients));
  }, []);

  useEffect(() => {
    if (selectedPatient) {
      const { ancAPI } = require('@/lib/api');
      ancAPI.list({ patient_id: selectedPatient }).then(setVisits).catch(() => setVisits([]));
    }
  }, [selectedPatient]);

  const handleAssess = async () => {
    if (!selectedPatient) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await screeningAPI.assess({
        patient_id: selectedPatient,
        anc_visit_id: selectedVisit || undefined,
      });
      setResult(res);
    } catch (err: any) {
      setResult({ error: err.response?.data?.detail || 'Assessment failed' });
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = patients.filter(p =>
    p.full_name.toLowerCase().includes(patientSearch.toLowerCase()) ||
    p.patient_id.toLowerCase().includes(patientSearch.toLowerCase())
  );

  const StatusIcon = ({ status }: { status: string }) => {
    if (status === 'risk_flagged') return <AlertTriangle className="w-6 h-6 text-red-500" />;
    if (status === 'no_risk_identified') return <CheckCircle className="w-6 h-6 text-green-500" />;
    return <Info className="w-6 h-6 text-amber-500" />;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard" className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary-500" /> HRP Screening Engine
          </h1>
          <p className="text-sm text-gray-500">High-risk pregnancy screening assessment</p>
        </div>
      </div>

      {/* Disclaimer Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Clinical Tool Disclaimer</p>
            <p className="text-xs text-amber-700 mt-1">
              This screening engine uses DEMONSTRATION-ONLY rules. All results require review by qualified medical professionals. 
              Screening rules have NOT been officially verified against government PMSMA guidelines. 
              This tool does not diagnose patients or replace clinical judgment.
            </p>
          </div>
        </div>
      </div>

      {/* Selection Form */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Select Patient for Assessment</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Search Patient</label>
            <input className="input" placeholder="Type patient name or ID..."
              value={patientSearch} onChange={e => setPatientSearch(e.target.value)} />
          </div>
          <div>
            <label className="label">Select Patient <span className="text-red-500">*</span></label>
            <select className="input" value={selectedPatient}
              onChange={e => { setSelectedPatient(e.target.value); setResult(null); }}>
              <option value="">Select a patient...</option>
              {filteredPatients.map(p => (
                <option key={p.id} value={p.id}>{p.full_name} ({p.patient_id})</option>
              ))}
            </select>
          </div>
          {visits.length > 0 && (
            <div>
              <label className="label">Select ANC Visit (optional – uses most recent if not selected)</label>
              <select className="input" value={selectedVisit} onChange={e => setSelectedVisit(e.target.value)}>
                <option value="">Most recent ANC visit</option>
                {visits.map((v: any) => (
                  <option key={v.id} value={v.id}>
                    ANC {v.visit_number} – {v.visit_date} (Hb: {v.haemoglobin || 'N/A'}, BP: {v.bp_systolic}/{v.bp_diastolic})
                  </option>
                ))}
              </select>
            </div>
          )}
          <button onClick={handleAssess} disabled={!selectedPatient || loading}
            className="btn-secondary flex items-center gap-2 w-full justify-center py-3">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Shield className="w-5 h-5" />}
            {loading ? 'Running Assessment...' : 'Run HRP Screening Assessment'}
          </button>
        </div>
      </div>

      {/* Results */}
      {result && !result.error && (
        <div className="space-y-4">
          {/* Status Card */}
          <div className={`card border-2 ${result.status === 'risk_flagged' ? 'border-red-300 bg-red-50' : result.status === 'no_risk_identified' ? 'border-green-300 bg-green-50' : 'border-amber-300 bg-amber-50'}`}>
            <div className="flex items-start gap-4">
              <StatusIcon status={result.status} />
              <div>
                <h3 className="font-bold text-lg text-gray-900">
                  {result.status === 'risk_flagged' && '⚠️ Risk Factor(s) Identified – Medical Review Required'}
                  {result.status === 'no_risk_identified' && '✓ No Configured Risk Factors Identified in Recorded Data'}
                  {result.status === 'incomplete' && '⚠ Incomplete Assessment – Additional Information Required'}
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  Patient: {result.patient_name} · {result.flags_count} factor(s) flagged · {result.total_factors_checked} factors checked
                </p>
                <p className="text-xs text-gray-500 mt-1">Rules Version: {result.rules_version} · {new Date(result.assessment_date).toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* Flagged Factors */}
          {result.flags?.length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4 text-red-700">🚩 Flagged Risk Indicators</h3>
              <div className="space-y-3">
                {result.flags.map((flag: any, i: number) => (
                  <div key={i} className={`rounded-lg p-4 border ${
                    flag.severity === 'critical' ? 'bg-red-50 border-red-200' :
                    flag.severity === 'high' ? 'bg-orange-50 border-orange-200' :
                    'bg-yellow-50 border-yellow-200'
                  }`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`badge-${flag.severity}`}>{flag.severity.toUpperCase()}</span>
                          <span className="font-semibold text-gray-900">{flag.name}</span>
                        </div>
                        <p className="text-sm text-gray-600">{flag.flag_reason}</p>
                        {flag.observed_value && (
                          <p className="text-sm font-medium text-gray-800 mt-1">Observed value: {flag.observed_value}</p>
                        )}
                        {flag.guidance_note && (
                          <p className="text-xs text-gray-500 mt-2 italic">{flag.guidance_note}</p>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-amber-600 mt-2 font-medium">{flag.disclaimer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Missing Data */}
          {result.missing_fields?.length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-amber-700 mb-3">⚠ Missing Data Fields</h3>
              <p className="text-sm text-gray-600 mb-2">The following fields were not available for assessment:</p>
              <div className="flex flex-wrap gap-2">
                {result.missing_fields.map((f: string) => (
                  <span key={f} className="badge-warning">{f.replace(/_/g, ' ')}</span>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-3">
                Missing data means those risk factors could not be evaluated. 
                A missing observation should not be interpreted as a normal result.
              </p>
            </div>
          )}

          {/* Final Disclaimer */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <p className="text-xs text-blue-700">{result.disclaimer}</p>
          </div>

          {/* Actions */}
          {result.flags?.length > 0 && (
            <div className="flex gap-3">
              <Link href={`/referrals/new?patient_id=${result.patient_id}&assessment_id=${result.assessment_id}`}
                className="btn-primary flex items-center gap-2">
                <Shield className="w-4 h-4" /> Create Referral for This Patient
              </Link>
            </div>
          )}
        </div>
      )}

      {result?.error && (
        <div className="card bg-red-50 border border-red-200">
          <p className="text-red-700 font-medium">Error: {result.error}</p>
        </div>
      )}

      {/* Active Rules Reference */}
      {rules && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Active Screening Rules (Demo Configuration)</h2>
          <div className="bg-amber-50 border border-amber-200 rounded p-3 mb-4">
            <p className="text-xs text-amber-700">
              <strong>DEMONSTRATION ONLY:</strong> {rules.disclaimer}
            </p>
          </div>
          <div className="space-y-2">
            {rules.factors?.map((f: any) => (
              <div key={f.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <span className="text-sm font-medium text-gray-900">{f.name}</span>
                  <span className="text-xs text-gray-500 ml-2">({f.category})</span>
                </div>
                <span className={`badge-${f.severity}`}>{f.severity}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
