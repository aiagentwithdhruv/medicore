import { Activity, FileText, AlertTriangle, Stethoscope } from "lucide-react";
import { VitalReading, MedicalReport, Alert, Encounter } from "@/types";
import { formatDateTime } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { ALERT_SEVERITY_BADGE, VITAL_TYPE_LABELS } from "@/lib/constants";
import { getVitalUnit } from "@/lib/utils";

type TimelineEvent =
  | { type: "vital"; data: VitalReading; timestamp: string }
  | { type: "report"; data: MedicalReport; timestamp: string }
  | { type: "alert"; data: Alert; timestamp: string }
  | { type: "encounter"; data: Encounter; timestamp: string };

function buildTimeline(
  vitals: VitalReading[],
  reports: MedicalReport[],
  alerts: Alert[],
  encounters: Encounter[]
): TimelineEvent[] {
  const events: TimelineEvent[] = [
    ...vitals.map((v) => ({ type: "vital" as const, data: v, timestamp: v.recorded_at })),
    ...reports.map((r) => ({ type: "report" as const, data: r, timestamp: r.created_at })),
    ...alerts.map((a) => ({ type: "alert" as const, data: a, timestamp: a.created_at })),
    ...encounters.map((e) => ({ type: "encounter" as const, data: e, timestamp: e.encounter_date })),
  ];
  return events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

interface TimelineEventItemProps {
  event: TimelineEvent;
}

function TimelineEventItem({ event }: TimelineEventItemProps) {
  const icons = {
    vital: Activity,
    report: FileText,
    alert: AlertTriangle,
    encounter: Stethoscope,
  };

  const iconColors = {
    vital: "text-primary bg-primary-light",
    report: "text-purple-600 bg-purple-100",
    alert: "text-warning-dark bg-warning-light",
    encounter: "text-success bg-success-light",
  };

  const Icon = icons[event.type];
  const iconColor = iconColors[event.type];

  let title = "";
  let subtitle = "";

  if (event.type === "vital") {
    const v = event.data;
    title = `${VITAL_TYPE_LABELS[v.vital_type]}: ${v.value} ${getVitalUnit(v.vital_type)}`;
    subtitle = v.is_abnormal ? "Abnormal reading" : "Normal";
  } else if (event.type === "report") {
    title = event.data.title;
    subtitle = `${event.data.report_type.replace("_", " ")} • ${event.data.status}`;
  } else if (event.type === "alert") {
    title = event.data.title;
    subtitle = event.data.message;
  } else if (event.type === "encounter") {
    title = `${event.data.encounter_type.replace("_", " ")} Visit`;
    subtitle = event.data.chief_complaint ?? event.data.diagnosis ?? "";
  }

  return (
    <div className="flex items-start gap-3">
      <div className="relative">
        <div
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full flex-shrink-0",
            iconColor
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="flex-1 pb-4 border-b border-border last:border-0 last:pb-0">
        <p className="text-sm font-medium text-text-primary">{title}</p>
        {subtitle && <p className="text-xs text-text-muted mt-0.5 line-clamp-2">{subtitle}</p>}
        <p className="text-xs text-text-muted mt-1">{formatDateTime(event.timestamp)}</p>
      </div>
    </div>
  );
}

interface PatientTimelineProps {
  vitals?: VitalReading[];
  reports?: MedicalReport[];
  alerts?: Alert[];
  encounters?: Encounter[];
}

export function PatientTimeline({
  vitals = [],
  reports = [],
  alerts = [],
  encounters = [],
}: PatientTimelineProps) {
  const events = buildTimeline(vitals, reports, alerts, encounters);

  if (events.length === 0) {
    return (
      <div className="py-8 text-center">
        <p className="text-sm text-text-muted">No timeline events yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {events.slice(0, 20).map((event, i) => (
        <TimelineEventItem key={`${event.type}-${i}`} event={event} />
      ))}
    </div>
  );
}
