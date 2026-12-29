import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

export function validateRequest(req, _res, next) {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const errors = result.array({ onlyFirstError: true }).map((err) => ({
      field: err.path,
      message: err.msg,
    }));

    return next(new ApiError(400, 'Validation failed', errors));
  }

  return next();
}
