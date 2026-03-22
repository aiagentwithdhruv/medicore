"use client";

import { useState, useEffect, useCallback } from "react";
import { Alert, AlertStats } from "@/types";
import { alertsService, AlertFilters } from "@/services/alerts";

interface UseAlertsState {
  alerts: Alert[];
  activeAlerts: Alert[];
  stats: AlertStats | null;
  total: number;
  isLoading: boolean;
  error: string | null;
}

export function useAlerts(filters?: AlertFilters) {
  const [state, setState] = useState<UseAlertsState>({
    alerts: [],
    activeAlerts: [],
    stats: null,
    total: 0,
    isLoading: false,
    error: null,
  });

  const fetchAlerts = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const [paginated, active, stats] = await Promise.all([
        alertsService.list(filters),
        alertsService.getActive(),
        alertsService.getStats(),
      ]);
      setState({
        alerts: paginated.data,
        total: paginated.total,
        activeAlerts: active,
        stats,
        isLoading: false,
        error: null,
      });
    } catch {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: "Failed to load alerts",
      }));
    }
  }, [filters]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const acknowledge = useCallback(
    async (alertId: string, notes?: string): Promise<void> => {
      const updated = await alertsService.acknowledge(alertId, notes);
      setState((prev) => ({
        ...prev,
        alerts: prev.alerts.map((a) => (a.id === alertId ? updated : a)),
        activeAlerts: prev.activeAlerts.filter((a) => a.id !== alertId),
      }));
    },
    []
  );

  const resolve = useCallback(
    async (alertId: string, notes?: string): Promise<void> => {
      const updated = await alertsService.resolve(alertId, notes);
      setState((prev) => ({
        ...prev,
        alerts: prev.alerts.map((a) => (a.id === alertId ? updated : a)),
        activeAlerts: prev.activeAlerts.filter((a) => a.id !== alertId),
      }));
    },
    []
  );

  const addAlert = useCallback((alert: Alert) => {
    setState((prev) => ({
      ...prev,
      alerts: [alert, ...prev.alerts],
      activeAlerts: [alert, ...prev.activeAlerts],
      total: prev.total + 1,
    }));
  }, []);

  return {
    ...state,
    refetch: fetchAlerts,
    acknowledge,
    resolve,
    addAlert,
  };
}
