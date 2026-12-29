import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Plus, RefreshCw, RotateCcw } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import SearchBar from '../components/common/SearchBar';
import FilterDropdown from '../components/common/FilterDropdown';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Toast from '../components/common/Toast';
import TaskTable from '../components/tasks/TaskTable';
import TaskCard from '../components/tasks/TaskCard';
import TaskForm from '../components/tasks/TaskForm';
import TaskDetailModal from '../components/tasks/TaskDetailModal';
import TaskListSkeleton from '../components/tasks/TaskListSkeleton';
import { useTasks } from '../hooks/useTasks';
import { getTaskById } from '../services/taskService';
import { parseApiError } from '../services/api';
import {
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  SORT_OPTIONS,
  STATUS_META,
} from '../utils/taskOptions';

function Tasks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFromUrl = searchParams.get('status') || '';
  const validInitialStatus = STATUS_META[statusFromUrl] ? statusFromUrl : '';

  const {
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
    sortValue,
    setSort,
    setPage,
    hasActiveFilters,
    resetFilters,
    refresh,
    createTask,
    updateTask,
    deleteTask,
  } = useTasks({ initialStatus: validInitialStatus, limit: 10 });

  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formFieldErrors, setFormFieldErrors] = useState({});

  const [viewingTask, setViewingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message, id: Date.now() });
  }, []);

  // Keep status filter synced when user navigates via sidebar status links.
  useEffect(() => {
    const nextStatus = STATUS_META[statusFromUrl] ? statusFromUrl : '';
    if (nextStatus !== status) {
      setStatus(nextStatus);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFromUrl]);

  const pageTitle =
    status && STATUS_META[status]
      ? `${STATUS_META[status].label} Tasks`
      : 'All Tasks';

  function handleStatusChange(nextStatus) {
    setStatus(nextStatus);
    const nextParams = new URLSearchParams(searchParams);
    if (nextStatus) {
      nextParams.set('status', nextStatus);
    } else {
      nextParams.delete('status');
    }
    setSearchParams(nextParams, { replace: true });
  }

  function handleResetFilters() {
    resetFilters();
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('status');
    setSearchParams(nextParams, { replace: true });
  }

  function openCreateForm() {
    setEditingTask(null);
    setFormError('');
    setFormFieldErrors({});
    setIsTaskFormOpen(true);
  }

  function openEditForm(task) {
    setViewingTask(null);
    setEditingTask(task);
    setFormError('');
    setFormFieldErrors({});
    setIsTaskFormOpen(true);
  }

  function closeTaskForm() {
    if (isSaving) return;
    setIsTaskFormOpen(false);
    setEditingTask(null);
    setFormError('');
    setFormFieldErrors({});
  }

  async function handleViewTask(task) {
    // Open immediately with current row data, then fetch latest details from API.
    setViewingTask(task);
    try {
      const freshTask = await getTaskById(task.id);
      setViewingTask((current) =>
        current?.id === freshTask.id ? freshTask : current
      );
    } catch (err) {
      const parsed = parseApiError(err, 'Unable to load latest task details.');
      showToast('error', parsed.message);
      if (err.response?.status === 404) {
        setViewingTask(null);
        refresh();
      }
    }
  }

  async function handleSaveTask(payload) {
    if (isSaving) return;
    setIsSaving(true);
    setFormError('');
    setFormFieldErrors({});

    try {
      if (editingTask) {
        await updateTask(editingTask.id, payload);
        showToast('success', 'Task updated successfully.');
      } else {
        await createTask(payload);
        showToast('success', 'Task created successfully.');
      }
      setIsTaskFormOpen(false);
      setEditingTask(null);
    } catch (err) {
      const parsed = parseApiError(
        err,
        editingTask ? 'Unable to update task.' : 'Unable to create task.'
      );
      setFormError(parsed.message);
      setFormFieldErrors(parsed.fieldErrors);
    } finally {
      setIsSaving(false);
    }
  }

  function requestDeleteTask(task) {
    setViewingTask(null);
    setDeletingTask(task);
  }

  async function handleConfirmDelete() {
    if (!deletingTask || isDeleting) return;
    setIsDeleting(true);

    try {
      await deleteTask(deletingTask.id);
      showToast('success', 'Task deleted successfully.');
      setDeletingTask(null);
    } catch (err) {
      const parsed = parseApiError(err, 'Unable to delete task.');
      showToast('error', parsed.message);
      if (err.response?.status === 404) {
        setDeletingTask(null);
        refresh();
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <DashboardLayout
      title={pageTitle}
      subtitle="Search, filter, sort, and manage your tasks"
      onAddTask={openCreateForm}
    >
      <div className="space-y-5">
        {/* Page action row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              {pageTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {isLoading
                ? 'Loading your tasks...'
                : `${pagination.totalTasks} ${
                    pagination.totalTasks === 1 ? 'task' : 'tasks'
                  } found`}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:outline-none"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Task
          </button>
        </div>

        {/* Search & Filters toolbar */}
        <section
          aria-label="Search and filter tasks"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-5">
              <SearchBar
                value={searchInput}
                onChange={(val) => {
                  if (val === '') {
                    clearSearch();
                  } else {
                    setSearchInput(val);
                  }
                }}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:col-span-7">
              <FilterDropdown
                id="filter-status"
                label="Filter by status"
                placeholder="All statuses"
                value={status}
                onChange={handleStatusChange}
                options={STATUS_OPTIONS}
              />

              <FilterDropdown
                id="filter-priority"
                label="Filter by priority"
                placeholder="All priorities"
                value={priority}
                onChange={setPriority}
                options={PRIORITY_OPTIONS}
              />

              <FilterDropdown
                id="sort-tasks"
                label="Sort tasks"
                placeholder={null}
                value={sortValue}
                onChange={setSort}
                options={SORT_OPTIONS}
              />
            </div>
          </div>

          {hasActiveFilters && (
            <div className="mt-3 flex items-center justify-end border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition hover:text-indigo-600"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Clear filters
              </button>
            </div>
          )}
        </section>

        {/* Task list container */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          {isLoading ? (
            <TaskListSkeleton rows={5} />
          ) : error ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                Failed to load tasks
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">{error}</p>
              <button
                type="button"
                onClick={refresh}
                className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : tasks.length === 0 ? (
            <EmptyState
              title={hasActiveFilters ? 'No matching tasks' : 'No tasks yet'}
              description={
                hasActiveFilters
                  ? 'Try adjusting or clearing your search and filters to see more tasks.'
                  : 'Create your first task to start organizing your work.'
              }
              actionLabel={hasActiveFilters ? 'Clear Filters' : 'Add Task'}
              onAction={hasActiveFilters ? handleResetFilters : openCreateForm}
            />
          ) : (
            <>
              <div className="hidden md:block">
                <TaskTable
                  tasks={tasks}
                  onView={handleViewTask}
                  onEdit={openEditForm}
                  onDelete={requestDeleteTask}
                />
              </div>
              <div className="grid gap-3 p-4 md:hidden">
                {tasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onView={handleViewTask}
                    onEdit={openEditForm}
                    onDelete={requestDeleteTask}
                  />
                ))}
              </div>
            </>
          )}

          {!error && (
            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              totalTasks={pagination.totalTasks}
              limit={pagination.limit}
              onPageChange={setPage}
              disabled={isLoading}
            />
          )}
        </section>
      </div>

      <TaskForm
        isOpen={isTaskFormOpen}
        initialTask={editingTask}
        isSubmitting={isSaving}
        submitError={formError}
        serverFieldErrors={formFieldErrors}
        onSubmit={handleSaveTask}
        onClose={closeTaskForm}
      />

      <TaskDetailModal
        task={viewingTask}
        onClose={() => setViewingTask(null)}
        onEdit={openEditForm}
        onDelete={requestDeleteTask}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingTask)}
        title="Delete task?"
        description={
          deletingTask
            ? `Are you sure you want to delete "${deletingTask.title}"? This action cannot be undone.`
            : undefined
        }
        isLoading={isDeleting}
        onCancel={() => {
          if (!isDeleting) setDeletingTask(null);
        }}
        onConfirm={handleConfirmDelete}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </DashboardLayout>
  );
}

export default Tasks;
