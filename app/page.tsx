'use client';

import React from 'react';
import Link from 'next/link';
import {
  Heart, Shield, ArrowRight, Activity, Users, Truck,
  Smartphone, MapPin, CheckCircle2, ChevronRight, FileText,
  AlertTriangle, Stethoscope, Clock, WifiOff
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      {/* Navigation */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-600 to-secondary-500 flex items-center justify-center text-white font-bold text-xl shadow-md">
              M
            </div>
            <div>
              <span className="text-xl font-bold text-gray-900 tracking-tight">Matri-Setu</span>
              <span className="block text-[10px] text-secondary-600 font-semibold tracking-wider uppercase -mt-1">
                मातृ-सेतु · Uttarakhand
              </span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
            <a href="#problem" className="hover:text-primary-600 transition-colors">The Challenge</a>
            <a href="#how-it-works" className="hover:text-primary-600 transition-colors">How It Works</a>
            <a href="#features" className="hover:text-primary-600 transition-colors">Platform Features</a>
            <a href="#roles" className="hover:text-primary-600 transition-colors">Frontline Roles</a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="btn-primary flex items-center gap-1.5 text-sm py-2 px-4 shadow-sm"
            >
              <span>Access Matri-Setu</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 bg-gradient-to-b from-primary-50/50 via-white to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
                <span>Maternal Healthcare for Remote Uttarakhand</span>
              </div>
              <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">
                Connecting Every Mother to <span className="text-primary-600">Timely Care</span>.
              </h1>
              <p className="text-lg text-gray-600 leading-relaxed">
                A digital healthcare coordination platform designed for early identification of high-risk pregnancies
                and synchronized referral management across remote Himalayan terrains.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <Link
                  href="/login"
                  className="btn-primary flex items-center justify-center gap-2 text-base py-3 px-6 shadow-md"
                >
                  <span>Launch Platform Demo</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="btn-outline flex items-center justify-center text-base py-3 px-6"
                >
                  Explore Workflow
                </a>
              </div>

              {/* Metric Highlights */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-gray-100">
                <div>
                  <p className="text-2xl font-bold text-gray-900">100%</p>
                  <p className="text-xs text-gray-500">Offline-Capable PWA</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary-600">5-Tier</p>
                  <p className="text-xs text-gray-500">Role-Based Access</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-secondary-600">e-Referral</p>
                  <p className="text-xs text-gray-500">Instant PDF & QR</p>
                </div>
              </div>
            </div>

            {/* Visual Card / Teaser */}
            <div className="relative">
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                      <Heart className="w-5 h-5 fill-red-500 text-red-500" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-gray-900">High-Risk Case Detected</p>
                      <p className="text-xs text-gray-500">Joshimath Block · Parvati Devi (MS000001)</p>
                    </div>
                  </div>
                  <span className="badge-critical">Critical PIH</span>
                </div>

                <div className="space-y-2 text-xs text-gray-600">
                  <div className="flex justify-between py-1.5 border-b border-gray-50">
                    <span className="text-gray-400">Blood Pressure:</span>
                    <span className="font-semibold text-red-600">150/95 mmHg (Elevated)</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-50">
                    <span className="text-gray-400">Haemoglobin:</span>
                    <span className="font-semibold text-orange-600">8.5 g/dL (Severe Anaemia)</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-gray-400">Coordinated Action:</span>
                    <span className="font-semibold text-primary-600">Referral REF000001 → Gopeshwar DH</span>
                  </div>
                </div>

                <div className="bg-primary-50 rounded-xl p-3 flex items-center justify-between text-xs text-primary-700">
                  <span>Transport 108: Confirmed</span>
                  <span className="font-mono font-bold">ETA: 45 min</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The Himalayan Challenge */}
      <section id="problem" className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
            <h2 className="text-xs font-bold text-secondary-600 uppercase tracking-widest">The Remote Health Challenge</h2>
            <p className="text-3xl font-extrabold text-gray-900">Why Mountainous Healthcare Needs Matri-Setu</p>
            <p className="text-gray-600 text-sm">
              Pregnant mothers in rugged Himalayan terrain face severe bottlenecks in critical antenatal intervention.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card space-y-3">
              <div className="w-10 h-10 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center font-bold">
                <MapPin className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-gray-900">Geographic & Transport Delays</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Rugged terrain, road blockages, and sparse transport mean high-risk pregnancies can take hours or days to reach tertiary surgical care.
              </p>
            </div>

            <div className="card space-y-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
                <WifiOff className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-gray-900">Intermittent Connectivity</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Frontline workers in valley hamlets frequently operate without reliable mobile data, leading to delayed paper registers and lost records.
              </p>
            </div>

            <div className="card space-y-3">
              <div className="w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-gray-900">Fragmented Referrals</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Receiving hospitals often receive no advance clinical notice or vital history before a high-risk patient arrives in critical distress.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="how-it-works" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
            <h2 className="text-xs font-bold text-primary-600 uppercase tracking-widest">Coordinated Workflow</h2>
            <p className="text-3xl font-extrabold text-gray-900">Seamless Continuum of Maternal Care</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Registration & ANC',
                desc: 'Frontline ASHA/ANM registers mother, logs vitals, haemoglobin, weight, and obstetric history even offline.',
              },
              {
                step: '02',
                title: 'HRP Rule Screening',
                desc: 'Configurable PMSMA-aligned screening flags risk factors like severe anaemia, hypertension, or high parity.',
              },
              {
                step: '03',
                title: 'e-Referral & Transport',
                desc: 'Medical Officer reviews and approves e-referral; QR document generated and emergency transport coordinated.',
              },
              {
                step: '04',
                title: 'Facility Admission & Post-Care',
                desc: 'Receiving hospital acknowledges patient, completes care, and assigns postnatal follow-up to local ASHA.',
              },
            ].map((s) => (
              <div key={s.step} className="p-5 rounded-xl border border-gray-100 bg-healthcare-bg space-y-2">
                <span className="text-2xl font-black text-primary-300">{s.step}</span>
                <h4 className="font-bold text-gray-900 text-sm">{s.title}</h4>
                <p className="text-xs text-gray-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles Grid */}
      <section id="roles" className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
            <h2 className="text-xs font-bold text-secondary-600 uppercase tracking-widest">Stakeholder Dashboards</h2>
            <p className="text-3xl font-extrabold text-gray-900">Designed for Every Frontline Role</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { role: 'ASHA Worker', color: 'border-green-300', desc: 'Door-to-door tracking, upcoming visit reminders, and post-referral home visits.' },
              { role: 'ANM', color: 'border-blue-300', desc: 'Detailed clinical ANC checkups, offline sync queue, and instant referral initiation.' },
              { role: 'Medical Officer', color: 'border-purple-300', desc: 'Clinical triage, review of flagged HRP indicators, and referral approvals.' },
              { role: 'Receiving Facility', color: 'border-orange-300', desc: 'Advance patient arrival notice, bed readiness, and referral completion records.' },
              { role: 'District Admin', color: 'border-red-300', desc: 'District-wide health analytics, facility referral rates, and resource tracking.' },
            ].map((r) => (
              <div key={r.role} className={`card border-t-4 ${r.color} p-4 space-y-2`}>
                <h4 className="font-bold text-gray-900 text-sm">{r.role}</h4>
                <p className="text-xs text-gray-500 leading-relaxed">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clinical Disclaimer Callout */}
      <section className="py-8 bg-blue-900 text-white">
        <div className="max-w-5xl mx-auto px-4 text-center space-y-2">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-blue-200">
            <Shield className="w-4 h-4 text-blue-300" />
            <span>CLINICAL DECISION-SUPPORT NOTICE</span>
          </div>
          <p className="text-xs text-blue-100 max-w-3xl mx-auto leading-relaxed">
            Matri-Setu is an assistive healthcare coordination system. It does not replace medical officers, 
            diagnose medical conditions independently, or prescribe treatment. All screening indicators 
            require clinical verification by licensed healthcare practitioners.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-400">
          <p>© 2026 Matri-Setu · Dedicated to the mothers of Uttarakhand.</p>
          <div className="flex gap-4">
            <Link href="/login" className="hover:text-primary-600">Login</Link>
            <span>·</span>
            <span className="text-gray-300">Prototype Demonstrator</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
