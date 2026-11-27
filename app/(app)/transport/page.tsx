'use client';

import React, { useState, useEffect } from 'react';
import { transportAPI, patientsAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Truck, Plus, CheckCircle2, Clock, MapPin, AlertCircle, Phone, RefreshCw } from 'lucide-react';

const STATUS_OPTIONS = [
  'request_submitted', 'awaiting_confirmation', 'confirmed',
  'vehicle_assigned', 'patient_picked_up', 'reached_facility', 'cancelled'
];

export default function TransportPage() {
  const { user } = useAuth();
  const [transports, setTransports] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [updateModal, setUpdateModal] = useState<any>(null);

  // New transport form
  const [form, setForm] = useState({
    patient_id: '',
    service_type: '108',
    pickup_location: '',
    destination: 'Chamoli District Hospital, Gopeshwar',
    contact_name: '',
    contact_number: '',
    remarks: ''
  });

  // Status update form
  const [statusForm, setStatusForm] = useState({
    status: '',
    vehicle_number: '',
    driver_name: '',
    driver_contact: '',
    remarks: ''
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tList, pList] = await Promise.all([
        transportAPI.list(),
        patientsAPI.list({ limit: 100 })
      ]);
      setTransports(tList);
      setPatients(pList.patients);
    } catch (e) {
      //
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patient_id) return alert('Select patient');
    try {
      await transportAPI.create(form);
      setModalOpen(false);
      setForm({
        patient_id: '',
        service_type: '108',
        pickup_location: '',
        destination: 'Chamoli District Hospital, Gopeshwar',
        contact_name: '',
        contact_number: '',
        remarks: ''
      });
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to create transport request');
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateModal) return;
    try {
      await transportAPI.updateStatus(updateModal.id, statusForm);
      setUpdateModal(null);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Update failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Truck className="w-6 h-6 text-primary-500" /> Transport Coordination
          </h1>
          <p className="text-sm text-gray-500">Coordinate and monitor patient ambulance logistics</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="btn-primary flex items-center gap-1.5 text-sm"
        >
          <Plus className="w-4 h-4" /> Request Transport
        </button>
      </div>

      {/* Simulation Notice Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-amber-800 space-y-1">
          <p className="font-semibold">Simulated Transport Logistics Workflow</p>
          <p>
            This system coordinates 108/102 ambulance requests for prototype demonstration purposes with manual status updates. 
            It is architected for future direct API integration with government emergency transport services.
          </p>
        </div>
      </div>

      {/* Requests Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-2 text-center py-12 text-gray-400">Loading transport requests...</div>
        ) : transports.length === 0 ? (
          <div className="col-span-2 card text-center py-12 text-gray-400">No transport requests recorded.</div>
        ) : (
          transports.map((t) => (
            <div key={t.id} className="card space-y-3 border-l-4 border-l-primary-500">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-primary-600">{t.request_id}</span>
                  <span className="ml-2 inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                    Ambulance {t.service_type}
                  </span>
                </div>
                <span className="badge-info text-xs capitalize">
                  {t.status.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  <span>Pickup: <strong>{t.pickup_location}</strong></span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-primary-500" />
                  <span>Destination: <strong>{t.destination}</strong></span>
                </div>
                {t.contact_name && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    <span>Contact: {t.contact_name} ({t.contact_number || 'N/A'})</span>
                  </div>
                )}
                {t.vehicle_number && (
                  <div className="p-2 bg-gray-50 rounded text-xs space-y-0.5">
                    <p><strong>Vehicle:</strong> {t.vehicle_number}</p>
                    <p><strong>Driver:</strong> {t.driver_name} · {t.driver_contact}</p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <span className="text-[10px] text-gray-400">{t.requested_at?.split('T')[0]}</span>
                <button
                  onClick={() => {
                    setUpdateModal(t);
                    setStatusForm({
                      status: t.status,
                      vehicle_number: t.vehicle_number || '',
                      driver_name: t.driver_name || '',
                      driver_contact: t.driver_contact || '',
                      remarks: t.remarks || ''
                    });
                  }}
                  className="text-xs font-medium text-primary-600 hover:text-primary-800"
                >
                  Update Status →
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">New Transport Request</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="label">Patient *</label>
                <select
                  required
                  className="input"
                  value={form.patient_id}
                  onChange={(e) => {
                    const pid = e.target.value;
                    const p = patients.find(x => x.id === pid);
                    setForm(f => ({
                      ...f,
                      patient_id: pid,
                      pickup_location: p ? `${p.village}, Uttarakhand` : '',
                      contact_name: p?.emergency_contact_name || p?.full_name || '',
                      contact_number: p?.emergency_contact_number || p?.contact_number || ''
                    }));
                  }}
                >
                  <option value="">Select patient...</option>
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>{p.full_name} ({p.patient_id})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Service Type</label>
                  <select
                    className="input"
                    value={form.service_type}
                    onChange={(e) => setForm(f => ({ ...f, service_type: e.target.value }))}
                  >
                    <option value="108">108 (Emergency)</option>
                    <option value="102">102 (Maternal / JSSK)</option>
                    <option value="Hospital Ambulance">Hospital Ambulance</option>
                  </select>
                </div>
                <div>
                  <label className="label">Destination</label>
                  <input
                    className="input"
                    value={form.destination}
                    onChange={(e) => setForm(f => ({ ...f, destination: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="label">Pickup Location</label>
                <input
                  className="input"
                  value={form.pickup_location}
                  onChange={(e) => setForm(f => ({ ...f, pickup_location: e.target.value }))}
                  placeholder="Village / Road / Landmark"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Contact Name</label>
                  <input
                    className="input"
                    value={form.contact_name}
                    onChange={(e) => setForm(f => ({ ...f, contact_name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Contact Phone</label>
                  <input
                    className="input"
                    value={form.contact_number}
                    onChange={(e) => setForm(f => ({ ...f, contact_number: e.target.value }))}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-outline">Cancel</button>
                <button type="submit" className="btn-primary">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Status Modal */}
      {updateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">Update Transport Status</h3>
            <form onSubmit={handleUpdateStatus} className="space-y-3">
              <div>
                <label className="label">Status</label>
                <select
                  className="input capitalize"
                  value={statusForm.status}
                  onChange={(e) => setStatusForm(f => ({ ...f, status: e.target.value }))}
                >
                  {STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Vehicle Number</label>
                <input
                  className="input"
                  placeholder="UK-07-EA-1234"
                  value={statusForm.vehicle_number}
                  onChange={(e) => setStatusForm(f => ({ ...f, vehicle_number: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Driver Name</label>
                  <input
                    className="input"
                    value={statusForm.driver_name}
                    onChange={(e) => setStatusForm(f => ({ ...f, driver_name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Driver Contact</label>
                  <input
                    className="input"
                    value={statusForm.driver_contact}
                    onChange={(e) => setStatusForm(f => ({ ...f, driver_contact: e.target.value }))}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setUpdateModal(null)} className="btn-outline">Cancel</button>
                <button type="submit" className="btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
