import { AppShell } from "@/components/layout/app-shell";
import { UserRole } from "@/types";

export default function LabLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role={UserRole.Lab}>
      {children}
    </AppShell>
  );
}
