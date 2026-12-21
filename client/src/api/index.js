import { http } from './client.js';

const data = (response) => response.data.data;

export const api = {
  login: (credentials) => http.post('/auth/login', credentials).then(data),
  me: () => http.get('/auth/me').then(data),
  incidents: (params) => http.get('/incidents', { params }).then((response) => response.data),
  incident: (id) => http.get(`/incidents/${id}`).then(data),
  acknowledge: (id) => http.post(`/incidents/${id}/acknowledge`).then(data),
  resolve: (id) => http.post(`/incidents/${id}/resolve`).then(data),
  addNote: (id, message) => http.post(`/incidents/${id}/notes`, { message }).then(data),
  context: (id, format = 'json') =>
    http.get(`/incidents/${id}/context`, { params: { format } }).then(data),
  services: () => http.get('/services').then(data),
  service: (id) => http.get(`/services/${id}`).then(data),
  impact: (id) => http.get(`/services/${id}/impact`).then(data),
  updateService: (id, changes) => http.patch(`/services/${id}`, changes).then(data),
  deploys: (serviceId) => http.get('/deploys', { params: { serviceId, limit: 5 } }).then(data),
};
