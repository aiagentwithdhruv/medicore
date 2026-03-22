import { api } from "@/lib/api";
import { MedicalReport, PaginatedResponse, ReportStatus, ReportType } from "@/types";

export interface ReportFilters {
  page?: number;
  per_page?: number;
  report_type?: ReportType;
  status?: ReportStatus;
  patient_id?: string;
}

export interface ReviewPayload {
  doctor_notes: string;
  follow_up_required?: boolean;
  follow_up_date?: string;
}

export const reportsService = {
  async upload(
    patientId: string,
    file: File,
    metadata: {
      report_type: ReportType;
      title: string;
      lab_name?: string;
      report_date?: string;
    }
  ): Promise<MedicalReport> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("patient_id", patientId);
    formData.append("report_type", metadata.report_type);
    formData.append("title", metadata.title);
    if (metadata.lab_name) formData.append("lab_name", metadata.lab_name);
    if (metadata.report_date) formData.append("report_date", metadata.report_date);

    return api.postFormData<MedicalReport>("/api/v1/reports/upload", formData);
  },

  async getByPatient(patientId: string, filters?: Omit<ReportFilters, "patient_id">): Promise<PaginatedResponse<MedicalReport>> {
    return api.get<PaginatedResponse<MedicalReport>>(
      `/api/v1/reports/patient/${patientId}`,
      filters as Record<string, string | number | boolean | undefined>
    );
  },

  async list(filters?: ReportFilters): Promise<PaginatedResponse<MedicalReport>> {
    return api.get<PaginatedResponse<MedicalReport>>("/api/v1/reports", filters as Record<string, string | number | boolean | undefined>);
  },

  async getDetail(reportId: string): Promise<MedicalReport> {
    return api.get<MedicalReport>(`/api/v1/reports/${reportId}`);
  },

  async analyze(reportId: string): Promise<MedicalReport> {
    return api.post<MedicalReport>(`/api/v1/reports/${reportId}/analyze`);
  },

  async review(reportId: string, payload: ReviewPayload): Promise<MedicalReport> {
    return api.post<MedicalReport>(`/api/v1/reports/${reportId}/review`, payload);
  },

  async getMyReports(filters?: Omit<ReportFilters, "patient_id">): Promise<PaginatedResponse<MedicalReport>> {
    return api.get<PaginatedResponse<MedicalReport>>("/api/v1/reports/me", filters as Record<string, string | number | boolean | undefined>);
  },
};
