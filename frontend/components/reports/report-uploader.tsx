"use client";

import { useState, useCallback, useRef } from "react";
import { Upload, FileText, X, CheckCircle } from "lucide-react";
import { MedicalReport, ReportType } from "@/types";
import { reportsService } from "@/services/reports";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { cn, formatFileSize } from "@/lib/utils";
import { ApiRequestError } from "@/lib/api";

const REPORT_TYPE_OPTIONS = [
  { value: ReportType.BloodTest, label: "Blood Test" },
  { value: ReportType.Urinalysis, label: "Urinalysis" },
  { value: ReportType.Imaging, label: "Imaging (X-Ray, CT, MRI)" },
  { value: ReportType.Ecg, label: "ECG / EKG" },
  { value: ReportType.Pathology, label: "Pathology" },
  { value: ReportType.Microbiology, label: "Microbiology" },
  { value: ReportType.Other, label: "Other" },
];

const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

interface ReportUploaderProps {
  patientId: string;
  onUploaded?: (report: MedicalReport) => void;
}

export function ReportUploader({ patientId, onUploaded }: ReportUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [reportType, setReportType] = useState(ReportType.BloodTest);
  const [title, setTitle] = useState("");
  const [labName, setLabName] = useState("");
  const [reportDate, setReportDate] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<MedicalReport | null>(null);

  const validateFile = (f: File): string | null => {
    if (!ACCEPTED_TYPES.includes(f.type)) {
      return "Only PDF, JPEG, PNG, and WebP files are accepted.";
    }
    if (f.size > MAX_FILE_SIZE) {
      return `File size must be under ${formatFileSize(MAX_FILE_SIZE)}.`;
    }
    return null;
  };

  const handleFile = (f: File) => {
    const validationError = validateFile(f);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setFile(f);
    if (!title) {
      setTitle(f.name.replace(/\.[^.]+$/, ""));
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFile(droppedFile);
  }, []);

  const handleUpload = async () => {
    if (!file || !title) return;
    setIsUploading(true);
    setError(null);

    try {
      const report = await reportsService.upload(patientId, file, {
        report_type: reportType,
        title,
        lab_name: labName || undefined,
        report_date: reportDate || undefined,
      });
      setUploaded(report);
      onUploaded?.(report);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.detail);
      } else {
        setError("Upload failed. Please try again.");
      }
    } finally {
      setIsUploading(false);
    }
  };

  if (uploaded) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <div className="rounded-full bg-success-light p-4">
          <CheckCircle className="h-8 w-8 text-success" />
        </div>
        <div>
          <p className="text-base font-semibold text-text-primary">Report Uploaded Successfully</p>
          <p className="text-sm text-text-muted mt-1">{uploaded.title}</p>
          <p className="text-xs text-text-muted">AI analysis will be available shortly.</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            setUploaded(null);
            setFile(null);
            setTitle("");
          }}
        >
          Upload Another Report
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        className={cn(
          "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
          isDragging ? "border-primary bg-primary-light" : "border-border hover:border-primary hover:bg-bg",
          file && "border-success bg-success-light"
        )}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
        {file ? (
          <div className="flex flex-col items-center gap-2">
            <FileText className="h-8 w-8 text-success" />
            <p className="text-sm font-medium text-text-primary">{file.name}</p>
            <p className="text-xs text-text-muted">{formatFileSize(file.size)}</p>
            <button
              onClick={(e) => { e.stopPropagation(); setFile(null); }}
              className="text-xs text-error hover:underline flex items-center gap-1"
            >
              <X className="h-3 w-3" /> Remove
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Upload className="h-8 w-8 text-text-muted" />
            <p className="text-sm font-medium text-text-primary">
              Drop your report here or click to browse
            </p>
            <p className="text-xs text-text-muted">PDF, JPEG, PNG up to 20MB</p>
          </div>
        )}
      </div>

      {file && (
        <div className="space-y-3">
          <Input
            label="Report Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Complete Blood Count - March 2024"
            error={!title ? "Title is required" : undefined}
          />
          <Select
            label="Report Type"
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
            options={REPORT_TYPE_OPTIONS}
          />
          <Input
            label="Lab / Facility Name (optional)"
            value={labName}
            onChange={(e) => setLabName(e.target.value)}
            placeholder="e.g., City Medical Lab"
          />
          <Input
            label="Report Date (optional)"
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
          />
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-error-light border border-error px-4 py-3">
          <p className="text-sm text-error">{error}</p>
        </div>
      )}

      {file && (
        <Button
          onClick={handleUpload}
          disabled={!title}
          isLoading={isUploading}
          className="w-full"
        >
          <Upload className="h-4 w-4" />
          Upload Report
        </Button>
      )}
    </div>
  );
}
