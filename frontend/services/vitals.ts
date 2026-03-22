import { api } from "@/lib/api";
import { VitalReading, VitalsSnapshot, VitalsTrend, VitalType } from "@/types";

export interface VitalIngestionPayload {
  patient_id: string;
  vital_type: VitalType;
  value: number;
  unit: string;
  device_id?: string;
  is_manual?: boolean;
  notes?: string;
}

export interface VitalsFilters {
  vital_type?: VitalType;
  start_time?: string;
  end_time?: string;
  limit?: number;
}

export const vitalsService = {
  async ingest(payload: VitalIngestionPayload): Promise<VitalReading> {
    return api.post<VitalReading>("/api/v1/vitals", payload);
  },

  async ingestBatch(readings: VitalIngestionPayload[]): Promise<VitalReading[]> {
    return api.post<VitalReading[]>("/api/v1/vitals/batch", { readings });
  },

  async getByPatient(patientId: string, filters?: VitalsFilters): Promise<VitalReading[]> {
    return api.get<VitalReading[]>(`/api/v1/vitals/patient/${patientId}`, filters as Record<string, string | number | boolean | undefined>);
  },

  async getLatest(patientId: string): Promise<VitalsSnapshot> {
    return api.get<VitalsSnapshot>(`/api/v1/vitals/patient/${patientId}/latest`);
  },

  async getTrends(patientId: string, hours = 24): Promise<VitalsTrend[]> {
    return api.get<VitalsTrend[]>(`/api/v1/vitals/patient/${patientId}/trends`, { hours });
  },

  async getForMultiplePatients(patientIds: string[]): Promise<Record<string, VitalsSnapshot>> {
    return api.post<Record<string, VitalsSnapshot>>("/api/v1/vitals/bulk-latest", {
      patient_ids: patientIds,
    });
  },
};
