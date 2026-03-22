"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Building2,
  ClipboardList,
  FileText,
  Heart,
  History,
  Home,
  Settings,
  Upload,
  Users,
  Stethoscope,
  CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { UserRole } from "@/types";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
}

const PATIENT_NAV: NavItem[] = [
  { href: "/symptoms", label: "Symptom Checker", icon: Heart },
  { href: "/reports", label: "My Reports", icon: FileText },
  { href: "/history", label: "Medical History", icon: History },
  { href: "/appointments", label: "Appointments", icon: CalendarDays },
];

const NURSE_NAV: NavItem[] = [
  { href: "/nurse/dashboard", label: "Dashboard", icon: Home },
  { href: "/nurse/patients", label: "Patients", icon: Users },
  { href: "/nurse/alerts", label: "Alerts", icon: AlertTriangle },
];

const DOCTOR_NAV: NavItem[] = [
  { href: "/doctor/dashboard", label: "Dashboard", icon: Home },
  { href: "/doctor/patients", label: "Patients", icon: Users },
  { href: "/doctor/reports", label: "Reports", icon: FileText },
  { href: "/doctor/alerts", label: "Alerts", icon: AlertTriangle },
];

const LAB_NAV: NavItem[] = [
  { href: "/lab/upload", label: "Upload Report", icon: Upload },
  { href: "/lab/reports", label: "All Reports", icon: ClipboardList },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/departments", label: "Departments", icon: Building2 },
  { href: "/admin/knowledge", label: "Knowledge Base", icon: BookOpen },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  [UserRole.Patient]: PATIENT_NAV,
  [UserRole.Nurse]: NURSE_NAV,
  [UserRole.Doctor]: DOCTOR_NAV,
  [UserRole.Lab]: LAB_NAV,
  [UserRole.Admin]: ADMIN_NAV,
};

interface SidebarProps {
  role: UserRole;
}

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();
  const navItems = NAV_BY_ROLE[role] ?? [];

  return (
    <aside className="flex h-full w-60 flex-col bg-surface border-r border-border">
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-border">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <Activity className="h-4 w-4 text-white" />
        </div>
        <div>
          <p className="text-sm font-bold text-text-primary">MediCore</p>
          <p className="text-xs text-text-muted">AI Medical Assistant</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary-light text-primary"
                      : "text-text-muted hover:bg-bg hover:text-text-primary"
                  )}
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="px-3 py-4 border-t border-border">
        <div className="flex items-center gap-2 px-3 py-2">
          <Stethoscope className="h-4 w-4 text-text-muted" />
          <span className="text-xs text-text-muted">Medical Grade AI</span>
        </div>
      </div>
    </aside>
  );
}
