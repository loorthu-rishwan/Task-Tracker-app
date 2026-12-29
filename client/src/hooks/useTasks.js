import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getTasks,
  createTask as createTaskRequest,
  updateTask as updateTaskRequest,
  deleteTask as deleteTaskRequest,
} from '../services/taskService';
import { parseApiError } from '../services/api';

const DEFAULT_PAGINATION = {
  totalTasks: 0,
  currentPage: 1,
  totalPages: 0,
  limit: 10,
  hasNextPage: false,
  hasPreviousPage: false,
};

function isCanceledError(error) {
  return error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError';
}

export function useTasks({ initialStatus = '', limit = 10 } = {}) {
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    limit,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatusState] = useState(initialStatus);
  const [priority, setPriorityState] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);

  const abortControllerRef = useRef(null);

  // Debounce search input (350ms) and reset pagination to page 1.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  // Fetch tasks from backend whenever query parameters or refresh counter change.
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    async function fetchTasks() {
      setIsLoading(true);
      setError('');

      try {
        const result = await getTasks(
          {
            search: debouncedSearch,
            status,
            priority,
            sortBy,
            order,
            page,
            limit,
          },
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        // If deletions reduced totalPages below the current page, step back cleanly.
        if (result.pagination.totalPages > 0 && page > result.pagination.totalPages) {
          setPage(result.pagination.totalPages);
          return;
        }

        setTasks(result.tasks);
        setPagination(result.pagination);
      } catch (err) {
        if (isCanceledError(err) || controller.signal.aborted) {
          return;
        }
        const parsed = parseApiError(err, 'Unable to load tasks. Please try again.');
        setError(parsed.message);
        setTasks([]);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    fetchTasks();

    return () => {
      controller.abort();
    };
  }, [debouncedSearch, status, priority, sortBy, order, page, limit, refreshTick]);

  const setStatus = useCallback((nextStatus) => {
    setStatusState(nextStatus);
    setPage(1);
  }, []);

  const setPriority = useCallback((nextPriority) => {
    setPriorityState(nextPriority);
    setPage(1);
  }, []);

  const setSort = useCallback((sortValue) => {
    const [nextSortBy, nextOrder] = String(sortValue || 'createdAt:desc').split(':');
    setSortBy(nextSortBy || 'createdAt');
    setOrder(nextOrder === 'asc' ? 'asc' : 'desc');
    setPage(1);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusState('');
    setPriorityState('');
    setSortBy('createdAt');
    setOrder('desc');
    setPage(1);
  }, []);

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  const createTask = useCallback(async (taskData) => {
    const data = await createTaskRequest(taskData);
    setPage(1);
    setRefreshTick((tick) => tick + 1);
    return data;
  }, []);

  const updateTask = useCallback(async (id, taskData) => {
    const data = await updateTaskRequest(id, taskData);
    setRefreshTick((tick) => tick + 1);
    return data;
  }, []);

  const deleteTask = useCallback(async (id) => {
    const data = await deleteTaskRequest(id);
    setRefreshTick((tick) => tick + 1);
    return data;
  }, []);

  return {
    tasks,
    pagination,
    isLoading,
    error,
    searchInput,
    setSearchInput,
    clearSearch,
    status,
    setStatus,
    priority,
    setPriority,
    sortBy,
    order,
    sortValue: `${sortBy}:${order}`,
    setSort,
    page,
    setPage,
    hasActiveFilters: Boolean(searchInput.trim() || status || priority),
    resetFilters,
    refresh,
    createTask,
    updateTask,
    deleteTask,
  };
}
