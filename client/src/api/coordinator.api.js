import axiosInstance from './axiosInstance';

export async function fetchPendingCapstones(params = {}) {
  const { data } = await axiosInstance.get('/coordinator/pending-capstones', { params });
  return data;
}

export async function verifyCapstoneSubmission(id, verificationStatus) {
  const { data } = await axiosInstance.patch(`/coordinator/capstones/${id}/verify`, {
    verificationStatus,
  });
  return data;
}

export async function fetchFallbackRequests(params = {}) {
  const { data } = await axiosInstance.get('/coordinator/fallback-requests', { params });
  return data;
}

export async function updateUserRole(userId, role) {
  const { data } = await axiosInstance.patch(`/coordinator/users/${userId}/role`, { role });
  return data;
}
