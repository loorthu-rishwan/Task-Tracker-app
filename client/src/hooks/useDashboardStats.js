import { useCallback, useEffect, useRef, useState } from 'react';
import { getTaskStats, getTasks } from '../services/taskService';
import { parseApiError } from '../services/api';
import { useAuth } from './useAuth';

function isCanceledError(error) {
  return error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError';
}

export function useDashboardStats({ recentLimit = 5 } = {}) {
  const { user, isAuthenticated } = useAuth();
  const userId = user?.id || null;

  const [stats, setStats] = useState(null);
  const [recentTasks, setRecentTasks] = useState([]);
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [isRecentLoading, setIsRecentLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [recentError, setRecentError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const abortRef = useRef(null);

  // Reset state immediately when the authenticated user changes so stale data is never shown.
  useEffect(() => {
    setStats(null);
    setRecentTasks([]);
    setStatsError('');
    setRecentError('');
  }, [userId]);

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      setIsStatsLoading(false);
      setIsRecentLoading(false);
      return undefined;
    }

    if (abortRef.current) {
      abortRef.current.abort();
    }

    const controller = new AbortController();
    abortRef.current = controller;

    async function fetchDashboardData() {
      setIsStatsLoading(true);
      setIsRecentLoading(true);
      setStatsError('');
      setRecentError('');

      const [statsResult, tasksResult] = await Promise.allSettled([
        getTaskStats({ signal: controller.signal }),
        getTasks(
          {
            sortBy: 'createdAt',
            order: 'desc',
            page: 1,
            limit: recentLimit,
          },
          { signal: controller.signal }
        ),
      ]);

      if (controller.signal.aborted) return;

      if (statsResult.status === 'fulfilled') {
        const raw = statsResult.value;
        setStats({
          total: Number(raw.total) || 0,
          pending: Number(raw.pending) || 0,
          inProgress: Number(raw.inProgress) || 0,
          completed: Number(raw.completed) || 0,
        });
      } else if (!isCanceledError(statsResult.reason)) {
        const parsed = parseApiError(
          statsResult.reason,
          'Unable to load dashboard statistics.'
        );
        setStats(null);
        setStatsError(parsed.message);
      }

      if (tasksResult.status === 'fulfilled') {
        setRecentTasks(tasksResult.value.tasks);
      } else if (!isCanceledError(tasksResult.reason)) {
        const parsed = parseApiError(
          tasksResult.reason,
          'Unable to load recent tasks.'
        );
        setRecentTasks([]);
        setRecentError(parsed.message);
      }

      setIsStatsLoading(false);
      setIsRecentLoading(false);
    }

    fetchDashboardData();

    return () => {
      controller.abort();
    };
  }, [isAuthenticated, userId, recentLimit, refreshTick]);

  const refreshStats = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  return {
    stats,
    recentTasks,
    loading: isStatsLoading || isRecentLoading,
    isStatsLoading,
    isRecentLoading,
    error: statsError || recentError,
    statsError,
    recentError,
    refreshStats,
  };
}
