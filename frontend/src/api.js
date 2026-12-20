import axios from 'axios';

const BASE = (process.env.REACT_APP_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export const getJobs = (params) => axios.get(`${BASE}/api/jobs`, { params });
export const autoApply = (data) => axios.post(`${BASE}/api/jobs/auto-apply`, data);
export const generateCoverLetter = (data) => axios.post(`${BASE}/api/cover-letter`, data);
export const getApplications = () => axios.get(`${BASE}/api/applications`);
export const addApplication = (data) => axios.post(`${BASE}/api/applications`, data);
export const updateApplication = (id, data) => axios.put(`${BASE}/api/applications/${id}`, data);
export const deleteApplication = (id) => axios.delete(`${BASE}/api/applications/${id}`);
