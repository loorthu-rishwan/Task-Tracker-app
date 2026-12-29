import api from './api';

function pickTaskPayload(taskData) {
  // Never send userId or _id from the client; backend derives ownership from JWT.
  return {
    title: taskData.title,
    description: taskData.description ?? '',
    status: taskData.status ?? 'pending',
    priority: taskData.priority ?? 'medium',
    dueDate: taskData.dueDate || null,
  };
}

function cleanParams(params = {}) {
  const cleaned = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export async function getTasks(params = {}, options = {}) {
  const { data } = await api.get('/tasks', {
    params: cleanParams(params),
    signal: options.signal,
  });

  if (!data || data.success !== true || !Array.isArray(data.tasks)) {
    throw new Error('Unexpected response received while loading tasks.');
  }

  return {
    tasks: data.tasks,
    pagination: data.pagination || {
      totalTasks: data.tasks.length,
      currentPage: 1,
      totalPages: data.tasks.length > 0 ? 1 : 0,
      limit: Number(params.limit) || 10,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };
}

export async function getTaskById(id, options = {}) {
  const { data } = await api.get(`/tasks/${encodeURIComponent(id)}`, {
    signal: options.signal,
  });

  if (!data || data.success !== true || !data.task) {
    throw new Error('Unexpected response received while loading task details.');
  }

  return data.task;
}

export async function createTask(taskData) {
  const { data } = await api.post('/tasks', pickTaskPayload(taskData));

  if (!data || data.success !== true || !data.task) {
    throw new Error('Unexpected response received while creating the task.');
  }

  return data;
}

export async function updateTask(id, taskData) {
  const { data } = await api.put(
    `/tasks/${encodeURIComponent(id)}`,
    pickTaskPayload(taskData)
  );

  if (!data || data.success !== true || !data.task) {
    throw new Error('Unexpected response received while updating the task.');
  }

  return data;
}

export async function deleteTask(id) {
  const { data } = await api.delete(`/tasks/${encodeURIComponent(id)}`);

  if (!data || data.success !== true) {
    throw new Error('Unexpected response received while deleting the task.');
  }

  return data;
}

export async function getTaskStats(options = {}) {
  const { data } = await api.get('/tasks/stats', {
    signal: options.signal,
  });

  if (!data || data.success !== true || !data.stats) {
    throw new Error('Unexpected response received while loading task statistics.');
  }

  return data.stats;
}
