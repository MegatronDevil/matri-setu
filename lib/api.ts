import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL !== undefined
  ? process.env.NEXT_PUBLIC_API_URL
  : (typeof window !== 'undefined' && window.location.hostname !== 'localhost' ? '' : 'http://localhost:8000');

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor to add JWT token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('matrisetu_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('matrisetu_token');
      localStorage.removeItem('matrisetu_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  login: async (username: string, password: string) => {
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);
    const res = await api.post('/api/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    return res.data;
  },
  me: () => api.get('/api/auth/me').then(r => r.data),
  logout: () => api.post('/api/auth/logout').then(r => r.data),
  changePassword: (data: any) => api.post('/api/auth/change-password', data).then(r => r.data),
};

// ─── Patients ─────────────────────────────────────────────────────────────────
export const patientsAPI = {
  list: (params?: any) => api.get('/api/patients', { params }).then(r => r.data),
  get: (id: string) => api.get(`/api/patients/${id}`).then(r => r.data),
  create: (data: any) => api.post('/api/patients', data).then(r => r.data),
  update: (id: string, data: any) => api.put(`/api/patients/${id}`, data).then(r => r.data),
};

// ─── ANC Visits ───────────────────────────────────────────────────────────────
export const ancAPI = {
  list: (params?: any) => api.get('/api/anc', { params }).then(r => r.data),
  get: (id: string) => api.get(`/api/anc/${id}`).then(r => r.data),
  create: (data: any) => api.post('/api/anc', data).then(r => r.data),
};

// ─── Screening ────────────────────────────────────────────────────────────────
export const screeningAPI = {
  assess: (data: any) => api.post('/api/screening/assess', data).then(r => r.data),
  getRules: () => api.get('/api/screening/rules').then(r => r.data),
  getPatientScreenings: (patientId: string) =>
    api.get(`/api/screening/assessments/${patientId}`).then(r => r.data),
  reviewAssessment: (id: string, data: any) =>
    api.put(`/api/screening/assessments/${id}/review`, data).then(r => r.data),
};

// ─── Referrals ────────────────────────────────────────────────────────────────
export const referralsAPI = {
  list: (params?: any) => api.get('/api/referrals', { params }).then(r => r.data),
  get: (id: string) => api.get(`/api/referrals/${id}`).then(r => r.data),
  create: (data: any) => api.post('/api/referrals', data).then(r => r.data),
  updateStatus: (id: string, data: any) =>
    api.put(`/api/referrals/${id}/status`, data).then(r => r.data),
  getPDFData: (id: string) => api.get(`/api/referrals/${id}/pdf-data`).then(r => r.data),
};

// ─── Transport ────────────────────────────────────────────────────────────────
export const transportAPI = {
  list: () => api.get('/api/transport').then(r => r.data),
  create: (data: any) => api.post('/api/transport', data).then(r => r.data),
  updateStatus: (id: string, data: any) =>
    api.put(`/api/transport/${id}/status`, data).then(r => r.data),
};

// ─── Follow-ups ───────────────────────────────────────────────────────────────
export const followupsAPI = {
  list: (params?: any) => api.get('/api/followups', { params }).then(r => r.data),
  create: (data: any) => api.post('/api/followups', data).then(r => r.data),
  update: (id: string, data: any) => api.put(`/api/followups/${id}`, data).then(r => r.data),
};

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const dashboardAPI = {
  summary: () => api.get('/api/dashboard/summary').then(r => r.data),
  referrals: () => api.get('/api/dashboard/referrals').then(r => r.data),
  facilities: () => api.get('/api/dashboard/facilities').then(r => r.data),
};

// ─── Facilities ───────────────────────────────────────────────────────────────
export const facilitiesAPI = {
  list: (params?: any) => api.get('/api/facilities', { params }).then(r => r.data),
  districts: () => api.get('/api/facilities/districts').then(r => r.data),
  blocks: (districtId?: string) =>
    api.get('/api/facilities/blocks', { params: districtId ? { district_id: districtId } : {} }).then(r => r.data),
};

// ─── Notifications ────────────────────────────────────────────────────────────
export const notificationsAPI = {
  list: () => api.get('/api/notifications').then(r => r.data),
  markRead: (id: string) => api.put(`/api/notifications/${id}/read`).then(r => r.data),
  markAllRead: () => api.put('/api/notifications/read-all').then(r => r.data),
};

// ─── Users ────────────────────────────────────────────────────────────────────
export const usersAPI = {
  list: (params?: any) => api.get('/api/users', { params }).then(r => r.data),
  create: (data: any) => api.post('/api/users', data).then(r => r.data),
};

// ─── Sync ─────────────────────────────────────────────────────────────────────
export const syncAPI = {
  push: (data: any) => api.post('/api/sync/push', data).then(r => r.data),
  pull: (since?: string) => api.get('/api/sync/pull', { params: since ? { since } : {} }).then(r => r.data),
  status: () => api.get('/api/sync/status').then(r => r.data),
};

export default api;
