import { AppShell } from "@/components/layout/app-shell";
import { UserRole } from "@/types";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role={UserRole.Admin}>
      {children}
    </AppShell>
  );
}
