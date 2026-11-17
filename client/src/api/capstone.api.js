import axiosInstance from './axiosInstance';

export async function fetchCapstones(params = {}) {
  const { data } = await axiosInstance.get('/capstones', { params });
  return data;
}

export async function fetchCapstoneById(id) {
  const { data } = await axiosInstance.get(`/capstones/${id}`);
  return data;
}

export async function createCapstone(formData) {
  const { data } = await axiosInstance.post('/capstones', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function updateCapstone(id, formData) {
  const { data } = await axiosInstance.put(`/capstones/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function deleteCapstone(id) {
  const { data } = await axiosInstance.delete(`/capstones/${id}`);
  return data;
}

export async function checkProposalSimilarity(payload) {
  const { data } = await axiosInstance.post('/capstones/check-similarity', payload);
  return data;
}

export function getManuscriptStreamUrl(id, { preview = false } = {}) {
  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  return `${baseUrl}/capstones/${id}/manuscript${preview ? '?preview=true' : ''}`;
}

export async function fetchManuscriptArrayBuffer(id, { preview = false } = {}) {
  const { data } = await axiosInstance.get(`/capstones/${id}/manuscript`, {
    params: preview ? { preview: 'true' } : undefined,
    responseType: 'arraybuffer',
  });
  return data;
}
