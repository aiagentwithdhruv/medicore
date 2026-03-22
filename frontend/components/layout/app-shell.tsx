"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, UserRole } from "@/types";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { Footer } from "./footer";
import { useAuth } from "@/hooks/useAuth";
import { LoadingPage } from "@/components/ui/loading";

interface AppShellProps {
  role: UserRole;
  title?: string;
  children: React.ReactNode;
}

export function AppShell({ role, title, children }: AppShellProps) {
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    }
    if (!isLoading && isAuthenticated && user && user.role !== role) {
      router.replace("/");
    }
  }, [isLoading, isAuthenticated, user, role, router]);

  if (isLoading) {
    return <LoadingPage message="Loading..." />;
  }

  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-bg">
      <Sidebar role={role} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header user={user} onLogout={logout} title={title} />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
        <Footer />
      </div>
    </div>
  );
}
