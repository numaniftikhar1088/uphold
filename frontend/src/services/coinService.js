import api from './api';

const getCoins = async (symbols = []) => {
  const params = symbols.length ? { symbols: symbols.join(',') } : {};
  const { data } = await api.get('/coins', { params });
  return data;
};

const getAllCoins = async (search = '', limit = 100) => {
  const params = {};
  if (search) params.search = search;
  if (limit)  params.limit  = limit;
  const { data } = await api.get('/coins/all', { params });
  return data;
};

export default { getCoins, getAllCoins };
