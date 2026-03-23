import api from '../context/axiosInstance';

export const getTodayTimelog = async (userId) => {
  const res = await api.post(`/timelogs/${userId}`);
  return res.data;
};

export const checkIn = async (userId) => {
  const res = await api.post('/add-timelogs', {
    user_id: userId,
    type: 'check-in',
  });
  return res.data;
};

export const checkOut = async (userId) => {
  const res = await api.post('/add-timelogs', {
    user_id: userId,
    type: 'check-out',
  });
  return res.data;
};

export const getTimelogRange = async (userId, start, end) => {
  const res = await api.post('/staff-timelog-range', {
    user_id: userId,
    start_date: start,
    end_date: end,
  });
  return res.data;
};