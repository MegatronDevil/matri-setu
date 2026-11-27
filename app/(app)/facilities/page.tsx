'use client';

import React, { useState, useEffect } from 'react';
import { facilitiesAPI } from '@/lib/api';
import { Building2, Phone, MapPin, Bed, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function FacilitiesPage() {
  const [facilities, setFacilities] = useState<any[]>([]);
  const [districts, setDistricts] = useState<any[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([facilitiesAPI.list(), facilitiesAPI.districts()])
      .then(([fList, dList]) => {
        setFacilities(fList);
        setDistricts(dList);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredFacilities = selectedDistrict
    ? facilities.filter(f => f.district_id === selectedDistrict)
    : facilities;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-primary-500" /> Healthcare Facilities Directory
          </h1>
          <p className="text-sm text-gray-500">Primary, Community & District Referral Centers in Uttarakhand</p>
        </div>

        {/* District Filter */}
        <select
          className="input max-w-xs"
          value={selectedDistrict}
          onChange={(e) => setSelectedDistrict(e.target.value)}
        >
          <option value="">All Districts (Chamoli, Pithoragarh...)</option>
          {districts.map(d => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-3 text-center py-12 text-gray-400">Loading facilities...</div>
        ) : filteredFacilities.length === 0 ? (
          <div className="col-span-3 card text-center py-12 text-gray-400">No facilities found.</div>
        ) : (
          filteredFacilities.map((f) => (
            <div key={f.id} className="card space-y-4 hover:shadow-card-hover transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-gray-900 text-base">{f.name}</h3>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-100 text-primary-800">
                    {f.facility_type}
                  </span>
                </div>
                {f.is_referral_center && (
                  <span className="badge-critical text-[10px] flex items-center gap-1 font-bold">
                    <ShieldCheck className="w-3 h-3" /> Referral Center
                  </span>
                )}
              </div>

              <div className="space-y-2 text-xs text-gray-600">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                  <span>{f.address}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span>{f.contact_number || '01372-252180'}</span>
                </div>
                {f.bed_capacity && (
                  <div className="flex items-center gap-2">
                    <Bed className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <span>Bed Capacity: <strong>{f.bed_capacity} beds</strong></span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <span className="text-green-600 flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Operational
                </span>
                <span className="text-gray-400">Uttarakhand Health Dept</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
