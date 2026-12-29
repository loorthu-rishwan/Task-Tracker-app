import jwt from 'jsonwebtoken';
import ApiError from '../utils/ApiError.js';
import { isValidObjectId } from '../utils/objectId.js';

export function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || typeof authHeader !== 'string') {
    return next(new ApiError(401, 'Authentication token is required'));
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1].trim()) {
    return next(new ApiError(401, 'Invalid authorization header format'));
  }

  const token = parts[1].trim();
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return next(new Error('JWT_SECRET is not configured'));
  }

  try {
    const decoded = jwt.verify(token, secret);
    const userId = decoded?.sub;

    if (!userId || !isValidObjectId(userId)) {
      return next(new ApiError(401, 'Invalid authentication token'));
    }

    req.user = { id: userId };
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Authentication token has expired'));
    }
    return next(new ApiError(401, 'Invalid authentication token'));
  }
}
