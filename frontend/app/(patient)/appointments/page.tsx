import { CalendarDays } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";

export default function AppointmentsPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-text-primary">Appointments</h1>
        <p className="text-sm text-text-muted mt-1">Manage your upcoming appointments</p>
      </div>

      <Card>
        <EmptyState
          icon={CalendarDays}
          title="Appointments coming soon"
          description="Online appointment scheduling is being developed. Please contact the front desk to schedule an appointment."
        />
      </Card>
    </div>
  );
}
