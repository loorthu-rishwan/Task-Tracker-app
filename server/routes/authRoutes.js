import { Router } from 'express';
import {
  register,
  login,
  getMe,
  logout,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  registerValidation,
  loginValidation,
} from '../validators/authValidator.js';

const router = Router();

router.post('/register', registerValidation, validateRequest, register);
router.post('/login', loginValidation, validateRequest, login);
router.get('/me', authenticate, getMe);
router.post('/logout', logout);

export default router;
