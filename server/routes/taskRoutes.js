import { Router } from 'express';
import {
  create,
  getAll,
  getStats,
  getById,
  update,
  remove,
} from '../controllers/taskController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  taskIdParamValidation,
  createTaskValidation,
  updateTaskValidation,
  listTasksQueryValidation,
} from '../validators/taskValidator.js';

const router = Router();

// All task endpoints require a valid JWT.
router.use(authenticate);

// Register /stats before /:id so Express does not treat "stats" as a task ID.
router.get('/stats', getStats);

router.post('/', createTaskValidation, validateRequest, create);
router.get('/', listTasksQueryValidation, validateRequest, getAll);
router.get('/:id', taskIdParamValidation, validateRequest, getById);
router.put('/:id', updateTaskValidation, validateRequest, update);
router.delete('/:id', taskIdParamValidation, validateRequest, remove);

export default router;
