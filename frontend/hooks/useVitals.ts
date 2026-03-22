"use client";

import { useState, useEffect, useCallback } from "react";
import { VitalReading, VitalsSnapshot, VitalsTrend } from "@/types";
import { vitalsService, VitalsFilters } from "@/services/vitals";

interface UseVitalsState {
  readings: VitalReading[];
  snapshot: VitalsSnapshot | null;
  trends: VitalsTrend[];
  isLoading: boolean;
  error: string | null;
}

export function useVitals(patientId: string | null, filters?: VitalsFilters) {
  const [state, setState] = useState<UseVitalsState>({
    readings: [],
    snapshot: null,
    trends: [],
    isLoading: false,
    error: null,
  });

  const fetchVitals = useCallback(async () => {
    if (!patientId) return;
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const [readings, snapshot, trends] = await Promise.all([
        vitalsService.getByPatient(patientId, filters),
        vitalsService.getLatest(patientId),
        vitalsService.getTrends(patientId),
      ]);
      setState({ readings, snapshot, trends, isLoading: false, error: null });
    } catch {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: "Failed to load vitals data",
      }));
    }
  }, [patientId, filters]);

  useEffect(() => {
    fetchVitals();
  }, [fetchVitals]);

  const addReading = useCallback((reading: VitalReading) => {
    setState((prev) => ({
      ...prev,
      readings: [reading, ...prev.readings],
      snapshot: prev.snapshot
        ? {
            ...prev.snapshot,
            [reading.vital_type]: reading,
            recorded_at: reading.recorded_at,
          }
        : null,
    }));
  }, []);

  return {
    ...state,
    refetch: fetchVitals,
    addReading,
  };
}
