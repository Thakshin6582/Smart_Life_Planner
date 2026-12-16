const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Request failed with status ${response.status}.`);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const api = {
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
