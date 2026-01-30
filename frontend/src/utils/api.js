import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  loginOffice: (credentials) => api.post('/auth/office/login', credentials),
  loginAdmin: (credentials) => api.post('/auth/admin/login', credentials),
  loginResearcher: (credentials) => api.post('/auth/researcher/login', credentials)
};

// Office API
export const officeAPI = {
  getProfile: () => api.get('/office/profile'),
  getResearchers: () => api.get('/office/researchers'),
  getResearcherDetail: (employeeId) => api.get(`/office/researchers/${employeeId}`)
};

// Researcher API
export const researcherAPI = {
  // Profile
  getProfile: () => api.get('/researcher/profile'),
  updateProfile: (data) => api.put('/researcher/profile', data),
  getStats: () => api.get('/researcher/stats'),
  
  // Papers
  getMyPapers: () => api.get('/researcher/papers'),
  getPaperCoAuthors: (paperId) => api.get(`/researcher/papers/${paperId}/coauthors`),
  addCoAuthor: (paperId, data) => api.post(`/researcher/papers/${paperId}/coauthors`, data),
  removeCoAuthor: (paperId, researcherId) => api.delete(`/researcher/papers/${paperId}/coauthors/${researcherId}`),
  updateCoAuthorRole: (paperId, researcherId, data) => api.put(`/researcher/papers/${paperId}/coauthors/${researcherId}`, data),
  
  // Skills
  getMySkills: () => api.get('/researcher/skills'),
  addSkill: (data) => api.post('/researcher/skills', data),
  updateSkill: (equipmentId, data) => api.put(`/researcher/skills/${equipmentId}`, data),
  removeSkill: (equipmentId) => api.delete(`/researcher/skills/${equipmentId}`),
  
  // Journals
  getMyJournals: () => api.get('/researcher/journals'),
  
  // Lookup data
  getAllResearchers: () => api.get('/researcher/lookup/researchers'),
  getAllEquipment: () => api.get('/researcher/lookup/equipment')
};

// Admin API

export const adminAPI = {
  // Researchers
  getResearchers: () => api.get('/admin/researchers'),
  createResearcher: (data) => api.post('/admin/researchers', data),
  updateResearcher: (id, data) => api.put(`/admin/researchers/${id}`, data),
  deleteResearcher: (id) => api.delete(`/admin/researchers/${id}`),
  resetResearcherPassword: (id) => api.post(`/admin/researchers/${id}/reset-password`),
  createResearcherLogin: (id, data) => api.post(`/admin/researchers/${id}/create-login`, data),
  
  // Offices
  getOffices: () => api.get('/admin/offices'),
  createOffice: (data) => api.post('/admin/offices', data),
  updateOffice: (id, data) => api.put(`/admin/offices/${id}`, data),
  deleteOffice: (id) => api.delete(`/admin/offices/${id}`),
  
  // Journals
  getJournals: () => api.get('/admin/journals'),
  createJournal: (data) => api.post('/admin/journals', data),
  updateJournal: (id, data) => api.put(`/admin/journals/${id}`, data),
  deleteJournal: (id) => api.delete(`/admin/journals/${id}`),
  
  // Papers
  getPapers: () => api.get('/admin/papers'),
  createPaper: (data) => api.post('/admin/papers', data),
  updatePaper: (id, data) => api.put(`/admin/papers/${id}`, data),
  deletePaper: (id) => api.delete(`/admin/papers/${id}`),
  
  // Equipment
  getEquipment: () => api.get('/admin/equipment'),
  createEquipment: (data) => api.post('/admin/equipment', data),
  updateEquipment: (id, data) => api.put(`/admin/equipment/${id}`, data),
  deleteEquipment: (id) => api.delete(`/admin/equipment/${id}`),
  
  // Reports
  getOfficeOccupancyReport: () => api.get('/admin/reports/office-occupancy'),
  getEditorialLoadReport: () => api.get('/admin/reports/editorial-load'),
  getPublishingTrendReport: () => api.get('/admin/reports/publishing-trend')
};

export default api;