import api from './axios';

export const getAuthErrorMessage = (error, fallback) => {
  const responseData = error?.response?.data;
  const validationMessage = responseData?.errors
    ? Object.values(responseData.errors).flat().find((message) => typeof message === 'string')
    : undefined;

  if (responseData?.message || validationMessage) {
    return responseData.message || validationMessage;
  }

  if (error?.response) {
    return fallback;
  }

  if (error?.isAxiosError || error?.code === 'ERR_NETWORK' || error?.code === 'ECONNABORTED') {
    return 'Cannot reach the authentication server. Check that the backend is running and the API URL is correct.';
  }

  return error?.message || fallback;
};

export const loginApi = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

export const registerApi = async (userData) => {
  const response = await api.post('/auth/register', userData);
  return response.data;
};

export const getCurrentUserApi = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

export const logoutApi = async () => {
  const response = await api.post('/auth/logout');
  return response.data;
};
