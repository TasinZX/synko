"use client";

import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useEffect, useState } from "react";

export function DashboardHeader() {
  const [notifications, setNotifications] = useState<{ id: string; title: string; body: string; isRead: boolean }[]>([]);

  useEffect(() => {
    fetch("/api/notifications")
      .then((r) => r.ok ? r.json() : [])
      .then(setNotifications)
      .catch(() => {});
  }, []);

  const unread = notifications.filter((n) => !n.isRead).length;

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <header className="flex h-12 items-center gap-2 border-b border-white/[0.06] bg-[#08090a] px-3 sm:px-4">
      <SidebarTrigger className="text-[#7a7d85] hover:text-white" />
      <div className="flex-1" />

      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="relative h-8 w-8 text-[#7a7d85] hover:text-white" />}>
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 h-4 w-4 rounded-full bg-[#5e6ad2] flex items-center justify-center text-[10px] font-bold text-white">
              {unread}
            </span>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <div className="flex items-center justify-between px-3 py-2">
            <span className="text-sm font-medium text-white">Notifications</span>
            {unread > 0 && (
              <Button variant="ghost" size="sm" onClick={markAllRead} className="h-6 text-xs text-[#7a7d85]">
                Mark all read
              </Button>
            )}
          </div>
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-[#7a7d85]">
              No notifications
            </div>
          ) : (
            notifications.slice(0, 10).map((n) => (
              <DropdownMenuItem key={n.id} className="flex flex-col items-start gap-0.5 px-3 py-2.5">
                <span className={`text-sm ${n.isRead ? "text-[#7a7d85]" : "font-medium text-white"}`}>
                  {n.title}
                </span>
                <span className="text-[13px] text-[#7a7d85]">{n.body}</span>
              </DropdownMenuItem>
            ))
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
