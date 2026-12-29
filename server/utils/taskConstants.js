export const TASK_STATUSES = ['pending', 'in-progress', 'completed'];
export const TASK_PRIORITIES = ['low', 'medium', 'high'];
export const MAX_TITLE_LENGTH = 150;
export const MAX_DESCRIPTION_LENGTH = 2000;

export const ALLOWED_SORT_FIELDS = [
  'dueDate',
  'createdAt',
  'updatedAt',
  'title',
  'priority',
];
export const ALLOWED_SORT_ORDERS = ['asc', 'desc'];

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;
export const MAX_SEARCH_LENGTH = 100;
