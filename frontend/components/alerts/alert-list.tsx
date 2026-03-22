"use client";

import { CheckCircle, Clock, ChevronRight } from "lucide-react";
import { Alert, AlertSeverity, AlertStatus } from "@/types";
import { cn, formatRelativeTime } from "@/lib/utils";
import { ALERT_SEVERITY_BADGE, ALERT_SEVERITY_LABELS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { AlertTriangle } from "lucide-react";

interface AlertListItemProps {
  alert: Alert;
  onAcknowledge?: (id: string) => void;
  onResolve?: (id: string) => void;
  onClick?: (alert: Alert) => void;
}

function AlertListItem({ alert, onAcknowledge, onResolve, onClick }: AlertListItemProps) {
  const severityClass = ALERT_SEVERITY_BADGE[alert.severity];
  const severityLabel = ALERT_SEVERITY_LABELS[alert.severity];
  const isActive = alert.status === AlertStatus.Active;
  const isEmergency = alert.severity === AlertSeverity.Emergency;

  return (
    <div
      className={cn(
        "flex items-start gap-4 px-4 py-3 border-b border-border last:border-0",
        isEmergency && "bg-red-50",
        onClick && "cursor-pointer hover:bg-bg transition-colors"
      )}
      onClick={onClick ? () => onClick(alert) : undefined}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
              severityClass
            )}
          >
            {severityLabel}
          </span>
          <span className="text-xs text-text-muted capitalize">
            {alert.status.replace("_", " ")}
          </span>
        </div>
        <p className="text-sm font-medium text-text-primary truncate">{alert.title}</p>
        <p className="text-xs text-text-muted mt-0.5 line-clamp-2">{alert.message}</p>
        {alert.patient && (
          <p className="text-xs text-primary mt-1">{alert.patient.full_name}</p>
        )}
      </div>

      <div className="flex flex-col items-end gap-2 flex-shrink-0">
        <p className="text-xs text-text-muted flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {formatRelativeTime(alert.created_at)}
        </p>

        {isActive && (
          <div className="flex items-center gap-1">
            {onAcknowledge && (
              <Button
                variant="secondary"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onAcknowledge(alert.id);
                }}
              >
                Ack
              </Button>
            )}
            {onResolve && (
              <Button
                variant="primary"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onResolve(alert.id);
                }}
              >
                <CheckCircle className="h-3 w-3" />
                Resolve
              </Button>
            )}
          </div>
        )}

        {onClick && <ChevronRight className="h-4 w-4 text-text-muted" />}
      </div>
    </div>
  );
}

interface AlertListProps {
  alerts: Alert[];
  onAcknowledge?: (id: string) => void;
  onResolve?: (id: string) => void;
  onAlertClick?: (alert: Alert) => void;
  isLoading?: boolean;
}

export function AlertList({
  alerts,
  onAcknowledge,
  onResolve,
  onAlertClick,
  isLoading = false,
}: AlertListProps) {
  if (isLoading) {
    return (
      <div className="bg-surface border border-border rounded-lg">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="px-4 py-3 border-b border-border last:border-0 animate-pulse">
            <div className="h-3 w-16 bg-border rounded mb-2" />
            <div className="h-4 w-2/3 bg-border rounded mb-1" />
            <div className="h-3 w-full bg-border rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div className="bg-surface border border-border rounded-lg">
        <EmptyState
          icon={AlertTriangle}
          title="No alerts"
          description="No alerts to display."
        />
      </div>
    );
  }

  return (
    <div className="bg-surface border border-border rounded-lg overflow-hidden">
      {alerts.map((alert) => (
        <AlertListItem
          key={alert.id}
          alert={alert}
          onAcknowledge={onAcknowledge}
          onResolve={onResolve}
          onClick={onAlertClick}
        />
      ))}
    </div>
  );
}
