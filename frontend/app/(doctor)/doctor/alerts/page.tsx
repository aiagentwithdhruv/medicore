"use client";

import { useState } from "react";
import { Alert, AlertSeverity, AlertStatus } from "@/types";
import { useAlerts } from "@/hooks/useAlerts";
import { AlertList } from "@/components/alerts/alert-list";
import { AlertDetail } from "@/components/alerts/alert-detail";
import { Modal } from "@/components/ui/modal";

export default function DoctorAlertsPage() {
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);

  const { alerts, isLoading, acknowledge, resolve } = useAlerts({
    severity: AlertSeverity.Critical,
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-text-primary">Critical Alerts</h1>
        <p className="text-sm text-text-muted mt-1">
          Critical and emergency alerts requiring your attention
        </p>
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
