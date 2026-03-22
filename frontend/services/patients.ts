import { api } from "@/lib/api";
import { MedicalHistory, PaginatedResponse, Patient } from "@/types";

export interface PatientFilters {
  page?: number;
  per_page?: number;
  status?: string;
  department_id?: string;
  search?: string;
}

export interface ConsentRecord {
  patient_id: string;
  data_sharing: boolean;
  research_participation: boolean;
  marketing_communications: boolean;
  updated_at: string;
}

export const patientsService = {
  async list(filters?: PatientFilters): Promise<PaginatedResponse<Patient>> {
    return api.get<PaginatedResponse<Patient>>("/api/v1/patients", filters as Record<string, string | number | boolean | undefined>);
  },

  async get(patientId: string): Promise<Patient> {
    return api.get<Patient>(`/api/v1/patients/${patientId}`);
  },

  async create(data: Partial<Patient>): Promise<Patient> {
    return api.post<Patient>("/api/v1/patients", data);
  },

  async update(patientId: string, data: Partial<Patient>): Promise<Patient> {
    return api.patch<Patient>(`/api/v1/patients/${patientId}`, data);
  },

  async getHistory(patientId: string): Promise<MedicalHistory[]> {
    return api.get<MedicalHistory[]>(`/api/v1/patients/${patientId}/history`);
  },

  async addHistory(patientId: string, data: Partial<MedicalHistory>): Promise<MedicalHistory> {
    return api.post<MedicalHistory>(`/api/v1/patients/${patientId}/history`, data);
  },

  async updateHistory(
    patientId: string,
    historyId: string,
    data: Partial<MedicalHistory>
  ): Promise<MedicalHistory> {
    return api.patch<MedicalHistory>(
      `/api/v1/patients/${patientId}/history/${historyId}`,
      data
    );
  },

  async getConsent(patientId: string): Promise<ConsentRecord> {
    return api.get<ConsentRecord>(`/api/v1/patients/${patientId}/consent`);
  },

  async setConsent(patientId: string, consent: Partial<ConsentRecord>): Promise<ConsentRecord> {
    return api.put<ConsentRecord>(`/api/v1/patients/${patientId}/consent`, consent);
  },

  async getMyProfile(): Promise<Patient> {
    return api.get<Patient>("/api/v1/patients/me");
  },
};
