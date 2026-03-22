"use client";

import { CheckCircle, Clock, User, AlertTriangle, ChevronRight } from "lucide-react";
import { Alert, AlertStatus } from "@/types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ALERT_SEVERITY_BADGE, ALERT_SEVERITY_LABELS, VITAL_TYPE_LABELS } from "@/lib/constants";
import { formatDateTime, formatRelativeTime, getVitalUnit } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface AlertDetailProps {
  alert: Alert;
  onAcknowledge?: () => void;
  onResolve?: () => void;
  onEscalate?: () => void;
}

interface LifecycleStepProps {
  label: string;
  timestamp?: string;
  user?: string;
  isCompleted: boolean;
  isCurrent: boolean;
}

function LifecycleStep({ label, timestamp, user, isCompleted, isCurrent }: LifecycleStepProps) {
  return (
    <div className="flex items-start gap-3">
      <div
        className={cn(
          "mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center flex-shrink-0",
          isCompleted
            ? "border-success bg-success"
            : isCurrent
            ? "border-primary bg-primary-light"
            : "border-border bg-surface"
        )}
      >
        {isCompleted && <CheckCircle className="h-3 w-3 text-white" />}
        {isCurrent && <div className="h-2 w-2 rounded-full bg-primary" />}
      </div>
      <div>
        <p
          className={cn(
            "text-sm font-medium",
            isCompleted || isCurrent ? "text-text-primary" : "text-text-muted"
          )}
        >
          {label}
        </p>
        {timestamp && (
          <p className="text-xs text-text-muted mt-0.5">{formatDateTime(timestamp)}</p>
        )}
        {user && <p className="text-xs text-text-muted">by {user}</p>}
      </div>
    </div>
  );
}

export function AlertDetail({ alert, onAcknowledge, onResolve, onEscalate }: AlertDetailProps) {
  const severityBadge = ALERT_SEVERITY_BADGE[alert.severity];
  const severityLabel = ALERT_SEVERITY_LABELS[alert.severity];
  const isActive = alert.status === AlertStatus.Active;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Alert Details</CardTitle>
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
              severityBadge
            )}
          >
            {severityLabel}
          </span>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <p className="text-base font-semibold text-text-primary">{alert.title}</p>
            <p className="text-sm text-text-muted mt-1">{alert.message}</p>
          </div>

          {alert.vital_type && (
            <div className="rounded-lg bg-bg border border-border p-3">
              <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-1">
                Triggered by
              </p>
              <p className="text-sm text-text-primary">
                {VITAL_TYPE_LABELS[alert.vital_type]}:{" "}
                <span className="font-semibold text-error">
                  {alert.vital_value} {getVitalUnit(alert.vital_type)}
                </span>
              </p>
              {alert.threshold_exceeded && (
                <p className="text-xs text-text-muted mt-0.5">{alert.threshold_exceeded}</p>
              )}
            </div>
          )}

          {alert.patient && (
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-text-muted" />
              <p className="text-sm text-text-primary">{alert.patient.full_name}</p>
              <span className="text-xs text-text-muted">MRN: {alert.patient.mrn}</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-text-muted">
            <Clock className="h-3 w-3" />
            <span>Created {formatRelativeTime(alert.created_at)}</span>
            <span>&bull;</span>
            <span>{formatDateTime(alert.created_at)}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Alert Lifecycle</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <LifecycleStep
              label="Alert Created"
              timestamp={alert.created_at}
              isCompleted={true}
              isCurrent={false}
            />
            <LifecycleStep
              label="Acknowledged"
              timestamp={alert.acknowledged_at}
              user={alert.acknowledged_by?.full_name}
              isCompleted={!!alert.acknowledged_at}
              isCurrent={alert.status === AlertStatus.Acknowledged}
            />
            <LifecycleStep
              label="Resolved"
              timestamp={alert.resolved_at}
              user={alert.resolved_by?.full_name}
              isCompleted={!!alert.resolved_at}
              isCurrent={alert.status === AlertStatus.Resolved}
            />
          </div>
        </CardContent>
      </Card>

      {isActive && (
        <div className="flex items-center gap-2">
          {onAcknowledge && (
            <Button variant="secondary" onClick={onAcknowledge} className="flex-1">
              Acknowledge
            </Button>
          )}
          {onResolve && (
            <Button variant="primary" onClick={onResolve} className="flex-1">
              <CheckCircle className="h-4 w-4" />
              Mark Resolved
            </Button>
          )}
          {onEscalate && (
            <Button variant="danger" onClick={onEscalate} className="flex-1">
              <AlertTriangle className="h-4 w-4" />
              Escalate
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
