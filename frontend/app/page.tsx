"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/lib/api";
import { User, UserRole } from "@/types";
import { ROLE_HOME_ROUTES } from "@/lib/constants";
import { LoadingPage } from "@/components/ui/loading";

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    const user = getStoredUser<User>();
    if (user) {
      const route = ROLE_HOME_ROUTES[user.role as UserRole];
      router.replace(route);
    } else {
      router.replace("/login");
    }
  }, [router]);

  return <LoadingPage message="Loading MediCore..." />;
}
