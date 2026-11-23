import axiosInstance from './axiosInstance';

export async function fetchPendingCapstones(params = {}) {
  const { data } = await axiosInstance.get('/coordinator/pending-capstones', { params });
  return data;
}

export async function verifyCapstoneSubmission(id, verificationStatus, remarks = '') {
  const { data } = await axiosInstance.patch(`/coordinator/capstones/${id}/verify`, {
    verificationStatus,
    remarks,
  });
  return data;
}

export async function batchVerifyCapstones(ids, verificationStatus, remarks = '') {
  const { data } = await axiosInstance.patch('/coordinator/capstones/batch-verify', {
    ids,
    verificationStatus,
    remarks,
  });
  return data;
}

export async function verifyUserAccount(userId) {
  const { data } = await axiosInstance.patch(`/coordinator/users/${userId}/verify`);
  return data;
}

export async function fetchFallbackRequests(params = {}) {
  const { data } = await axiosInstance.get('/coordinator/fallback-requests', { params });
  return data;
}

export async function fetchAccessAuditLogs(params = {}) {
  const { data } = await axiosInstance.get('/coordinator/audit-logs', { params });
  return data;
}

export async function fetchUsers(params = {}) {
  const { data } = await axiosInstance.get('/coordinator/users', { params });
  return data;
}

export async function updateUserRole(userId, role) {
  const { data } = await axiosInstance.patch(`/coordinator/users/${userId}/role`, { role });
  return data;
}
