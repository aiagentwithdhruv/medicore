import { api } from "@/lib/api";
import { PaginatedResponse, SymptomAnalysis } from "@/types";

export interface SymptomAnalysisRequest {
  symptoms: string[];
  duration?: string;
  severity?: "mild" | "moderate" | "severe";
  additional_context?: string;
  age?: number;
  gender?: string;
  existing_conditions?: string[];
}

export const symptomsService = {
  async analyze(request: SymptomAnalysisRequest): Promise<SymptomAnalysis> {
    return api.post<SymptomAnalysis>("/api/v1/symptoms/analyze", request);
  },

  async getHistory(filters?: { page?: number; per_page?: number }): Promise<PaginatedResponse<SymptomAnalysis>> {
    return api.get<PaginatedResponse<SymptomAnalysis>>("/api/v1/symptoms/history", filters as Record<string, string | number | boolean | undefined>);
  },

  async getById(analysisId: string): Promise<SymptomAnalysis> {
    return api.get<SymptomAnalysis>(`/api/v1/symptoms/${analysisId}`);
  },

  async getByPatient(
    patientId: string,
    filters?: { page?: number; per_page?: number }
  ): Promise<PaginatedResponse<SymptomAnalysis>> {
    return api.get<PaginatedResponse<SymptomAnalysis>>(
      `/api/v1/symptoms/patient/${patientId}`,
      filters as Record<string, string | number | boolean | undefined>
    );
  },
};
