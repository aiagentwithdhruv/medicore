"use client";

import { AlertTriangle, X, Siren } from "lucide-react";
import { Alert, AlertSeverity } from "@/types";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/utils";

interface AlertBannerProps {
  alerts: Alert[];
  onDismiss?: (alertId: string) => void;
  onViewAll?: () => void;
}

export function AlertBanner({ alerts, onDismiss, onViewAll }: AlertBannerProps) {
  const criticalAlerts = alerts.filter(
    (a) => a.severity === AlertSeverity.Emergency || a.severity === AlertSeverity.Critical
  );

  if (criticalAlerts.length === 0) return null;

  const topAlert = criticalAlerts[0];
  const isEmergency = topAlert.severity === AlertSeverity.Emergency;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 px-4 py-3",
        isEmergency
          ? "bg-emergency text-white"
          : "bg-error text-white"
      )}
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-center gap-3 min-w-0">
        {isEmergency ? (
          <Siren className="h-5 w-5 flex-shrink-0 animate-pulse" />
        ) : (
          <AlertTriangle className="h-5 w-5 flex-shrink-0" />
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{topAlert.title}</p>
          <p className="text-xs opacity-90 truncate">
            {topAlert.message} &bull; {formatRelativeTime(topAlert.created_at)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {criticalAlerts.length > 1 && (
          <button
            onClick={onViewAll}
            className="text-xs font-medium underline underline-offset-2 opacity-90 hover:opacity-100"
          >
            +{criticalAlerts.length - 1} more
          </button>
        )}
        {onDismiss && (
          <button
            onClick={() => onDismiss(topAlert.id)}
            className="rounded p-0.5 opacity-80 hover:opacity-100 transition-opacity"
            aria-label="Dismiss alert"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
