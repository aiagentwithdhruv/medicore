import { AppShell } from "@/components/layout/app-shell";
import { UserRole } from "@/types";

export default function DoctorLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role={UserRole.Doctor}>
      {children}
    </AppShell>
  );
}
