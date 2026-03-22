import { AppShell } from "@/components/layout/app-shell";
import { UserRole } from "@/types";

export default function NurseLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role={UserRole.Nurse}>
      {children}
    </AppShell>
  );
}
