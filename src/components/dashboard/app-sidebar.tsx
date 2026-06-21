"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Inbox,
  Users,
  BarChart3,
  Settings,
  LogOut,
  ChevronUp,
  CheckCircle2,
  MessageSquare,
  Zap,
  Activity,
  FileText,
  Bell,
  Link2,
  Puzzle,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthStore } from "@/stores/auth-store";

const navGroups = [
  {
    label: null,
    items: [
      { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Communication",
    items: [
      { title: "Inbox", href: "/dashboard/inbox", icon: Inbox },
      { title: "Team Chat", href: "/dashboard/chat", icon: MessageSquare },
      { title: "Approvals", href: "/dashboard/approvals", icon: CheckCircle2 },
    ],
  },
  {
    label: "Operations",
    items: [
      { title: "Automations", href: "/dashboard/automation", icon: Zap },
      { title: "Saved Replies", href: "/dashboard/templates", icon: FileText },
    ],
  },
  {
    label: "Team",
    items: [
      { title: "Members", href: "/dashboard/team", icon: Users },
      { title: "Activity", href: "/dashboard/activity", icon: Activity },
    ],
  },
  {
    label: "Insights",
    items: [
      { title: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
    ],
  },
  {
    label: "System",
    items: [
      { title: "Extension", href: "/dashboard/extension", icon: Puzzle },
      { title: "Integrations", href: "/dashboard/accounts", icon: Link2 },
      { title: "Notifications", href: "/dashboard/notifications", icon: Bell },
      { title: "Settings", href: "/dashboard/settings", icon: Settings },
    ],
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    fetch("/api/approvals")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: unknown[]) => setPendingCount(data.length))
      .catch(() => {});
    const id = setInterval(() => {
      fetch("/api/approvals")
        .then((r) => (r.ok ? r.json() : []))
        .then((data: unknown[]) => setPendingCount(data.length))
        .catch(() => {});
    }, 30000);
    return () => clearInterval(id);
  }, []);

  return (
    <Sidebar className="border-r-0">
      <SidebarHeader className="px-4 py-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5e6ad2] text-white font-bold text-xs">
            S
          </div>
          <span className="text-[15px] font-semibold text-white tracking-tight">Synko</span>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {navGroups.map((group, gi) => (
          <SidebarGroup key={group.label ?? `group-${gi}`} className={group.label ? "py-1" : "py-0"}>
            {group.label && (
              <SidebarGroupLabel className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#4e5158]">
                {group.label}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        render={<Link href={item.href} />}
                        isActive={isActive}
                        className="h-8 px-2.5 rounded-lg text-[13px] font-medium transition-colors"
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                        {item.title === "Approvals" && pendingCount > 0 && (
                          <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[#5e6ad2] px-1.5 text-[10px] font-bold text-white">
                            {pendingCount}
                          </span>
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="px-2 pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger render={<SidebarMenuButton size="lg" className="h-10 rounded-lg" />}>
                <UserAvatar
                  name={user?.name || "User"}
                  src={user?.avatar}
                  className="h-7 w-7"
                  fallbackClassName="text-[10px]"
                />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-[13px] font-medium text-white truncate leading-tight">{user?.name}</span>
                  <span className="text-[11px] text-[#4e5158] truncate leading-tight">{user?.email}</span>
                </div>
                <ChevronUp className="ml-auto h-3.5 w-3.5 text-[#4e5158]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" className="w-56">
                <DropdownMenuItem render={<Link href="/dashboard/settings" />}>
                  <Settings className="mr-2 h-3.5 w-3.5" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={logout}>
                  <LogOut className="mr-2 h-3.5 w-3.5" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
