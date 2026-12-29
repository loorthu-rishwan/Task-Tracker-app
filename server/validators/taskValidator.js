import { body, param, query } from 'express-validator';
import { isValidObjectId } from '../utils/objectId.js';
import {
  TASK_STATUSES,
  TASK_PRIORITIES,
  MAX_TITLE_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  ALLOWED_SORT_FIELDS,
  ALLOWED_SORT_ORDERS,
  MAX_LIMIT,
  MAX_SEARCH_LENGTH,
} from '../utils/taskConstants.js';

function isValidDueDate(value) {
  if (value === null || value === '') {
    return true;
  }
  if (typeof value !== 'string') {
    return false;
  }
  const isoDateRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2}))?$/;
  if (!isoDateRegex.test(value)) {
    return false;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }
  // Reject overflowed calendar dates such as 2026-02-31.
  const datePart = value.slice(0, 10);
  const [year, month, day] = datePart.split('-').map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

export const taskIdParamValidation = [
  param('id')
    .custom((value) => isValidObjectId(value))
    .withMessage('Invalid task ID'),
];

export const createTaskValidation = [
  body('title')
    .exists({ values: 'null' })
    .withMessage('Title is required')
    .bail()
    .isString()
    .withMessage('Title must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: MAX_TITLE_LENGTH })
    .withMessage(`Title must not exceed ${MAX_TITLE_LENGTH} characters`),

  body('description')
    .optional({ values: 'undefined' })
    .custom((value) => value === null || typeof value === 'string')
    .withMessage('Description must be a string')
    .customSanitizer((value) => {
      if (value === null) return '';
      return typeof value === 'string' ? value.trim() : value;
    })
    .isLength({ max: MAX_DESCRIPTION_LENGTH })
    .withMessage(`Description must not exceed ${MAX_DESCRIPTION_LENGTH} characters`),

  body('status')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Status must be a string')
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),

  body('priority')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Priority must be a string')
    .isIn(TASK_PRIORITIES)
    .withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`),

  body('dueDate')
    .optional({ values: 'undefined' })
    .custom(isValidDueDate)
    .withMessage('Due date must be a valid ISO date (e.g., YYYY-MM-DD)'),
];

export const updateTaskValidation = [
  ...taskIdParamValidation,

  body('title')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Title must be a string')
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty')
    .isLength({ max: MAX_TITLE_LENGTH })
    .withMessage(`Title must not exceed ${MAX_TITLE_LENGTH} characters`),

  body('description')
    .optional({ values: 'undefined' })
    .custom((value) => value === null || typeof value === 'string')
    .withMessage('Description must be a string')
    .customSanitizer((value) => {
      if (value === null) return '';
      return typeof value === 'string' ? value.trim() : value;
    })
    .isLength({ max: MAX_DESCRIPTION_LENGTH })
    .withMessage(`Description must not exceed ${MAX_DESCRIPTION_LENGTH} characters`),

  body('status')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Status must be a string')
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),

  body('priority')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Priority must be a string')
    .isIn(TASK_PRIORITIES)
    .withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`),

  body('dueDate')
    .optional({ values: 'undefined' })
    .custom(isValidDueDate)
    .withMessage('Due date must be a valid ISO date (e.g., YYYY-MM-DD)'),
];

function isStrictIntegerInRange(value, min, max) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return false;
  }
  const num = Number(value);
  return Number.isSafeInteger(num) && num >= min && num <= max;
}

export const listTasksQueryValidation = [
  query('search')
    .optional({ values: 'undefined' })
    .isString()
    .withMessage('Search must be a string')
    .bail()
    .trim()
    .isLength({ max: MAX_SEARCH_LENGTH })
    .withMessage(`Search must not exceed ${MAX_SEARCH_LENGTH} characters`),

  query('status')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Status must be a string')
    .bail()
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),

  query('priority')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Priority must be a string')
    .bail()
    .isIn(TASK_PRIORITIES)
    .withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`),

  query('sortBy')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('sortBy must be a string')
    .bail()
    .isIn(ALLOWED_SORT_FIELDS)
    .withMessage(`sortBy must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}`),

  query('order')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('order must be a string')
    .bail()
    .isIn(ALLOWED_SORT_ORDERS)
    .withMessage(`order must be one of: ${ALLOWED_SORT_ORDERS.join(', ')}`),

  query('page')
    .optional({ values: 'undefined' })
    .custom((value) => isStrictIntegerInRange(value, 1, Number.MAX_SAFE_INTEGER))
    .withMessage('page must be a positive integer'),

  query('limit')
    .optional({ values: 'undefined' })
    .custom((value) => isStrictIntegerInRange(value, 1, MAX_LIMIT))
    .withMessage(`limit must be an integer between 1 and ${MAX_LIMIT}`),
];
