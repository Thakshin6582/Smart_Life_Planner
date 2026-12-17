const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch (cause) {
    const error = new Error(`Could not reach ${API_BASE_URL}. ${cause.message}`);
    error.name = 'ApiConnectionError';
    throw error;
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const error = new Error(body.error || `Request failed with status ${response.status}.`);
    error.name = 'ApiResponseError';
    error.status = response.status;
    throw error;
  }
  if (response.status === 204) return null;
  try {
    return await response.json();
  } catch (cause) {
    const error = new Error(`The API returned an invalid response: ${cause.message}`);
    error.name = 'ApiResponseError';
    throw error;
  }
}

export const api = {
  auth: {
    me: () => request('/auth/me'),
    login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    register: (name, email, password) => request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    resetPassword: (email, password, confirmPassword) => request('/auth/reset-password', { method: 'POST', body: JSON.stringify({ email, password, confirmPassword }) }),
    changePassword: (currentPassword, password) => request('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, password }) }),
    deleteAccount: (currentPassword) => request('/auth/account', { method: 'DELETE', body: JSON.stringify({ currentPassword }) }),
  },
  submitSupport: (data) => request('/support', { method: 'POST', body: JSON.stringify(data) }),
  list: (resource, query = '') => request(`/${resource}${query}`),
  get: (resource, id) => request(`/${resource}/${encodeURIComponent(id)}`),
  create: (resource, data) => request(`/${resource}`, { method: 'POST', body: JSON.stringify(data) }),
  update: (resource, id, data) => request(`/${resource}/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (resource, id) => request(`/${resource}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  dashboard: () => request('/dashboard'),
  financeSummary: () => request('/finance/summary'),
  calendar: (query = '') => request(`/calendar${query}`),
  profile: () => request('/profile'),
  updateProfile: (data) => request('/profile', { method: 'PUT', body: JSON.stringify(data) }),
  readAllNotifications: () => request('/notifications/read-all', { method: 'POST' }),
};

export { API_BASE_URL };
