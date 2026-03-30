import axios from 'axios';

const api = axios.create({
  baseURL: (import.meta as any).env.VITE_API_URL || 'http://localhost:8000',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

export default api;

// Chat
export const chatAPI = {
  send: (message: string, conversationId?: string, patientName?: string, lang: string = 'en') =>
    api.post('/chat', { message, conversation_id: conversationId, patient_name: patientName, lang }),
  book: (data: {
    conversation_id: string;
    doctor_id: string;
    date: string;
    time_slot: string;
    patient_name: string;
    patient_phone?: string;
    department: string;
    symptoms: string[];
  }) => api.post('/chat/book', data),
  newConversation: (patientName?: string, lang: string = 'en') => 
    api.post('/chat/new', { patient_name: patientName, lang }),
  finish: (id: string) => api.post(`/chat/finish/${id}`),
};

// Doctors
export const doctorsAPI = {
  list: (department?: string) =>
    api.get('/doctors', { params: department ? { department } : {} }),
  get: (id: string) => api.get(`/doctors/${id}`),
  create: (data: object) => api.post('/doctors', data),
  update: (id: string, data: object) => api.put(`/doctors/${id}`, data),
  delete: (id: string) => api.delete(`/doctors/${id}`),
  slots: (id: string, date?: string) =>
    api.get(`/doctors/${id}/slots`, { params: date ? { date } : {} }),
};

// Appointments
export const appointmentsAPI = {
  list: (status?: string, department?: string) =>
    api.get('/appointments', { params: { status, department } }),
  create: (data: object) => api.post('/appointments', data),
  update: (id: string, data: object) => api.put(`/appointments/${id}`, data),
  cancel: (id: string) => api.delete(`/appointments/${id}`),
  stats: () => api.get('/appointments/stats/summary'),
};

// Knowledge Base
export const kbAPI = {
  list: (type?: string) => api.get('/knowledge-base', { params: type ? { type } : {} }),
  create: (data: object) => api.post('/knowledge-base', data),
  update: (id: string, data: object) => api.put(`/knowledge-base/${id}`, data),
  delete: (id: string) => api.delete(`/knowledge-base/${id}`),
};

// Hospital
export const hospitalAPI = {
  get: () => api.get('/hospital'),
  update: (data: object) => api.post('/hospital', data),
  stats: () => api.get('/hospital/stats/summary'),
  defaultPrompt: () => api.get('/hospital/prompt/default'),
};

// Conversations
export const conversationsAPI = {
  list: (bookingStatus?: string) =>
    api.get('/conversations', { params: bookingStatus ? { booking_status: bookingStatus } : {} }),
  get: (id: string) => api.get(`/conversations/${id}`),
  delete: (id: string) => api.delete(`/conversations/${id}`),
};
