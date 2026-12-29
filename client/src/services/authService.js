import api from './api';

export async function registerUser({ name, email, password }) {
  const { data } = await api.post('/auth/register', {
    name,
    email,
    password,
  });

  if (!data || data.success !== true || !data.user) {
    throw new Error('Unexpected response received from registration service.');
  }

  return data;
}

export async function loginUser({ email, password }) {
  const { data } = await api.post('/auth/login', {
    email,
    password,
  });

  if (!data || data.success !== true || !data.token || !data.user) {
    throw new Error('Unexpected response received from login service.');
  }

  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get('/auth/me');

  if (!data || data.success !== true || !data.user) {
    throw new Error('Unexpected response received from user profile service.');
  }

  return data.user;
}

export async function logoutUser() {
  // Stateless backend endpoint; errors must never block client logout.
  await api.post('/auth/logout').catch(() => {});
}
