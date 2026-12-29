import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Loader,
  Plus,
  RefreshCw,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import SummaryCard from '../components/dashboard/SummaryCard';
import TaskStatusDistribution from '../components/dashboard/TaskStatusDistribution';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Toast from '../components/common/Toast';
import TaskTable from '../components/tasks/TaskTable';
import TaskCard from '../components/tasks/TaskCard';
import TaskForm from '../components/tasks/TaskForm';
import TaskDetailModal from '../components/tasks/TaskDetailModal';
import TaskListSkeleton from '../components/tasks/TaskListSkeleton';
import { useAuth } from '../hooks/useAuth';
import { useDashboardStats } from '../hooks/useDashboardStats';
import {
  createTask,
  updateTask,
  deleteTask,
  getTaskById,
} from '../services/taskService';
import { parseApiError } from '../services/api';

const SUMMARY_ITEMS = [
  {
    key: 'total',
    label: 'Total Tasks',
    description: 'View all tasks',
    to: '/tasks',
    icon: Layers,
    accentClass: 'bg-indigo-50 text-indigo-600',
  },
  {
    key: 'pending',
    label: 'Pending',
    description: 'Tasks waiting to start',
    to: '/tasks?status=pending',
    icon: Clock,
    accentClass: 'bg-amber-50 text-amber-600',
  },
  {
    key: 'inProgress',
    label: 'In Progress',
    description: 'Currently active tasks',
    to: '/tasks?status=in-progress',
    icon: Loader,
    accentClass: 'bg-blue-50 text-blue-600',
  },
  {
    key: 'completed',
    label: 'Completed',
    description: 'Finished tasks',
    to: '/tasks?status=completed',
    icon: CheckCircle2,
    accentClass: 'bg-emerald-50 text-emerald-600',
  },
];

function Dashboard() {
  const { user } = useAuth();
  const {
    stats,
    recentTasks,
    isStatsLoading,
    isRecentLoading,
    statsError,
    recentError,
    refreshStats,
  } = useDashboardStats({ recentLimit: 5 });

  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formFieldErrors, setFormFieldErrors] = useState({});

  const [viewingTask, setViewingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const firstName = user?.name ? user.name.trim().split(/\s+/)[0] : '';

  const showToast = useCallback((type, message) => {
    setToast({ type, message, id: Date.now() });
  }, []);

  const openCreateForm = useCallback(() => {
    setEditingTask(null);
    setFormError('');
    setFormFieldErrors({});
    setIsTaskFormOpen(true);
  }, []);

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
        refreshStats();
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
      refreshStats();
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
      refreshStats();
    } catch (err) {
      const parsed = parseApiError(err, 'Unable to delete task.');
      showToast('error', parsed.message);
      if (err.response?.status === 404) {
        setDeletingTask(null);
        refreshStats();
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle="Overview of your workspace and recent tasks"
      onAddTask={openCreateForm}
    >
      <div className="space-y-6">
        {/* Welcome Banner */}
        <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              {firstName ? `Welcome back, ${firstName}` : 'Welcome to TaskFlow'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Track priorities, monitor task progress, and stay on top of deadlines from one workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:outline-none"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add New Task
          </button>
        </section>

        {/* Stats Error Banner */}
        {statsError && !isStatsLoading && (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Failed to load task summary: {statsError}</span>
            </div>
            <button
              type="button"
              onClick={refreshStats}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        {/* Summary Cards */}
        <section
          aria-label="Task summary"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {SUMMARY_ITEMS.map((item) => (
            <SummaryCard
              key={item.key}
              label={item.label}
              count={stats ? stats[item.key] : 0}
              description={item.description}
              to={item.to}
              icon={item.icon}
              accentClass={item.accentClass}
              isLoading={isStatsLoading}
              hasError={Boolean(statsError)}
            />
          ))}
        </section>

        {/* Task Status Visualization */}
        <TaskStatusDistribution
          stats={stats}
          isLoading={isStatsLoading}
          error={statsError}
          onRetry={refreshStats}
        />

        {/* Recent Tasks */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Tasks</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Your 5 most recently created tasks
              </p>
            </div>
            <Link
              to="/tasks"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-indigo-600 transition hover:text-indigo-700"
            >
              View all tasks
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {isRecentLoading ? (
            <TaskListSkeleton rows={5} />
          ) : recentError ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                Unable to load recent tasks
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">{recentError}</p>
              <button
                type="button"
                onClick={refreshStats}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : recentTasks.length === 0 ? (
            <EmptyState
              title="No tasks yet"
              description="Create your first task to start tracking progress on your dashboard."
              actionLabel="Add New Task"
              onAction={openCreateForm}
            />
          ) : (
            <>
              <div className="hidden md:block">
                <TaskTable
                  tasks={recentTasks}
                  onView={handleViewTask}
                  onEdit={openEditForm}
                  onDelete={requestDeleteTask}
                />
              </div>
              <div className="grid gap-3 p-4 md:hidden">
                {recentTasks.map((task) => (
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

export default Dashboard;
