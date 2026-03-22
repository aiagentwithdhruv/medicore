import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, parseISO } from "date-fns";
import { VitalType } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  try {
    return format(parseISO(dateString), "MMM d, yyyy");
  } catch {
    return dateString;
  }
}

export function formatTime(dateString: string): string {
  try {
    return format(parseISO(dateString), "h:mm a");
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString: string): string {
  try {
    return format(parseISO(dateString), "MMM d, yyyy h:mm a");
  } catch {
    return dateString;
  }
}

export function formatRelativeTime(dateString: string): string {
  try {
    return formatDistanceToNow(parseISO(dateString), { addSuffix: true });
  } catch {
    return dateString;
  }
}

export function formatVitalValue(value: number, vitalType: VitalType): string {
  switch (vitalType) {
    case VitalType.Temperature:
      return value.toFixed(1);
    case VitalType.OxygenSaturation:
      return `${Math.round(value)}`;
    case VitalType.BloodGlucose:
      return value.toFixed(1);
    default:
      return Math.round(value).toString();
  }
}

export function getVitalUnit(vitalType: VitalType): string {
  switch (vitalType) {
    case VitalType.HeartRate:
      return "bpm";
    case VitalType.BloodPressureSystolic:
    case VitalType.BloodPressureDiastolic:
      return "mmHg";
    case VitalType.Temperature:
      return "°C";
    case VitalType.OxygenSaturation:
      return "%";
    case VitalType.RespiratoryRate:
      return "br/min";
    case VitalType.BloodGlucose:
      return "mg/dL";
    case VitalType.Weight:
      return "kg";
    default:
      return "";
  }
}

export function calculateAge(dateOfBirth: string): number {
  const dob = parseISO(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength)}...`;
}
