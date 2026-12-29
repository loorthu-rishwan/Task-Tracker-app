import {
  createTask,
  getTasksByUser,
  getTaskStatsByUser,
  getTaskById,
  updateTask,
  deleteTask,
} from '../services/taskService.js';

export async function create(req, res) {
  const task = await createTask(req.user.id, req.body);

  return res.status(201).json({
    success: true,
    message: 'Task created successfully',
    task,
  });
}

export async function getAll(req, res) {
  const { tasks, pagination } = await getTasksByUser(req.user.id, req.query);

  return res.status(200).json({
    success: true,
    tasks,
    pagination,
  });
}

export async function getStats(req, res) {
  const stats = await getTaskStatsByUser(req.user.id);

  return res.status(200).json({
    success: true,
    stats,
  });
}

export async function getById(req, res) {
  const task = await getTaskById(req.user.id, req.params.id);

  return res.status(200).json({
    success: true,
    task,
  });
}

export async function update(req, res) {
  const task = await updateTask(req.user.id, req.params.id, req.body);

  return res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    task,
  });
}

export async function remove(req, res) {
  await deleteTask(req.user.id, req.params.id);

  return res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
  });
}
