"use client";

import { useState } from "react";
import { Alert, AlertSeverity, AlertStatus } from "@/types";
import { useAlerts } from "@/hooks/useAlerts";
import { AlertList } from "@/components/alerts/alert-list";
import { AlertDetail } from "@/components/alerts/alert-detail";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ALERT_SEVERITY_LABELS } from "@/lib/constants";

const SEVERITY_OPTIONS = [
  { value: "", label: "All Severities" },
  ...Object.values(AlertSeverity).map((s) => ({
    value: s,
    label: ALERT_SEVERITY_LABELS[s],
  })),
];

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: AlertStatus.Active, label: "Active" },
  { value: AlertStatus.Acknowledged, label: "Acknowledged" },
  { value: AlertStatus.Resolved, label: "Resolved" },
];

export default function NurseAlertsPage() {
  const [severityFilter, setSeverityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);

  const { alerts, stats, isLoading, acknowledge, resolve } = useAlerts({
    severity: severityFilter as AlertSeverity || undefined,
    status: statusFilter as AlertStatus || undefined,
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-text-primary">Alert Management</h1>
        {stats && (
          <p className="text-sm text-text-muted">
            {stats.total_active} active alerts
          </p>
        )}
      </div>

      {stats && (
        <div className="grid grid-cols-4 gap-3 mb-4">
          {Object.entries(stats.by_severity).map(([severity, count]) => (
            <Card key={severity}>
              <CardContent className="text-center pt-0">
                <p className="text-xl font-bold text-text-primary">{count}</p>
                <p className="text-xs text-text-muted capitalize">{severity}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="flex gap-3 mb-4">
        <Select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          options={SEVERITY_OPTIONS}
        />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={STATUS_OPTIONS}
        />
      </div>

      <AlertList
        alerts={alerts}
        isLoading={isLoading}
        onAcknowledge={acknowledge}
        onResolve={resolve}
        onAlertClick={setSelectedAlert}
      />

      <Modal
        isOpen={!!selectedAlert}
        onClose={() => setSelectedAlert(null)}
        title="Alert Details"
        size="lg"
      >
        {selectedAlert && (
          <AlertDetail
            alert={selectedAlert}
            onAcknowledge={async () => {
              await acknowledge(selectedAlert.id);
              setSelectedAlert(null);
            }}
            onResolve={async () => {
              await resolve(selectedAlert.id);
              setSelectedAlert(null);
            }}
          />
        )}
      </Modal>
    </div>
  );
}
