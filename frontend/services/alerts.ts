import { api } from "@/lib/api";
import { Alert, AlertStats, PaginatedResponse, AlertSeverity, AlertStatus } from "@/types";

export interface AlertFilters {
  page?: number;
  per_page?: number;
  severity?: AlertSeverity;
  status?: AlertStatus;
  patient_id?: string;
  start_time?: string;
  end_time?: string;
}

export const alertsService = {
  async list(filters?: AlertFilters): Promise<PaginatedResponse<Alert>> {
    return api.get<PaginatedResponse<Alert>>("/api/v1/alerts", filters as Record<string, string | number | boolean | undefined>);
  },

  async get(alertId: string): Promise<Alert> {
    return api.get<Alert>(`/api/v1/alerts/${alertId}`);
  },

  async acknowledge(alertId: string, notes?: string): Promise<Alert> {
    return api.post<Alert>(`/api/v1/alerts/${alertId}/acknowledge`, { notes });
  },

  async resolve(alertId: string, notes?: string): Promise<Alert> {
    return api.post<Alert>(`/api/v1/alerts/${alertId}/resolve`, { notes });
  },

  async escalate(alertId: string, escalateTo: string, notes?: string): Promise<Alert> {
    return api.post<Alert>(`/api/v1/alerts/${alertId}/escalate`, {
      escalate_to_id: escalateTo,
      notes,
    });
  },

  async getActive(): Promise<Alert[]> {
    return api.get<Alert[]>("/api/v1/alerts/active");
  },

  async getStats(): Promise<AlertStats> {
    return api.get<AlertStats>("/api/v1/alerts/stats");
  },

  async getByPatient(patientId: string, filters?: Omit<AlertFilters, "patient_id">): Promise<PaginatedResponse<Alert>> {
    return api.get<PaginatedResponse<Alert>>(`/api/v1/alerts/patient/${patientId}`, filters as Record<string, string | number | boolean | undefined>);
  },
};
