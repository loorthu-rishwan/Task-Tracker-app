import {
  registerUser,
  loginUser,
  getUserById,
} from '../services/authService.js';

export async function register(req, res) {
  const user = await registerUser({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
  });

  return res.status(201).json({
    success: true,
    message: 'Registration successful',
    user,
  });
}

export async function login(req, res) {
  const { token, user } = await loginUser({
    email: req.body.email,
    password: req.body.password,
  });

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user,
  });
}

export async function getMe(req, res) {
  const user = await getUserById(req.user.id);

  return res.status(200).json({
    success: true,
    user,
  });
}

export function logout(_req, res) {
  // JWT authentication is stateless; client must discard the stored token.
  return res.status(200).json({
    success: true,
    message: 'Logout successful. Please remove the token from client storage.',
  });
}
