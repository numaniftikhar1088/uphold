import api from './api';

const submitKyc = async (kycData) => {
  const { data } = await api.post('/auth/me/kyc', kycData);
  return data;
};

const getPendingKyc = async () => {
  const { data } = await api.get('/auth/kyc/pending');
  return data;
};

const verifyKyc = async (userId, note) => {
  const { data } = await api.put(`/auth/kyc/${userId}/verify`, { note });
  return data;
};

const rejectKyc = async (userId, note) => {
  const { data } = await api.put(`/auth/kyc/${userId}/reject`, { note });
  return data;
};

export default {
  submitKyc,
  getPendingKyc,
  verifyKyc,
  rejectKyc,
};
