"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { useAuthStore } from "@/stores/auth-store";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, fetchUser } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push("/login");
    } else if (!user.onboardedAt) {
      // New users must complete extension setup before reaching the dashboard.
      router.push("/onboarding");
    }
  }, [loading, user, router]);

  // Avoid flashing the dashboard before the auth/onboarding gate resolves.
  if (loading || !user || !user.onboardedAt) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#08090a]">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#5e6ad2] border-t-transparent" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="bg-[#08090a]">
        <DashboardHeader />
        <main className="flex-1 overflow-auto px-5 py-4 sm:px-6 sm:py-5">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
