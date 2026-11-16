import axiosInstance from './axiosInstance';

export async function createAccessRequest(payload) {
  const { data } = await axiosInstance.post('/access-requests', payload);
  return data;
}

export async function fetchIncomingRequests(params = {}) {
  const { data } = await axiosInstance.get('/access-requests/my-incoming', { params });
  return data;
}

export async function fetchSentRequests() {
  const { data } = await axiosInstance.get('/access-requests/my-sent');
  return data;
}

export async function resolveAccessRequest(requestId, decision) {
  const { data } = await axiosInstance.patch(`/access-requests/${requestId}`, { decision });
  return data;
}
