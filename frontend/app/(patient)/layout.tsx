import { AppShell } from "@/components/layout/app-shell";
import { UserRole } from "@/types";

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role={UserRole.Patient}>
      {children}
    </AppShell>
  );
}
