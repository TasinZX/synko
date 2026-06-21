"use client";

import { useEffect, useState } from "react";
import { Check, CheckCheck, Inbox } from "lucide-react";
import { toast } from "sonner";

interface Notification {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  link: string | null;
  createdAt: string;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    fetch("/api/notifications").then((r) => r.ok ? r.json() : []).then(setNotifications).catch(() => {});
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    toast.success("All marked as read");
  }

  async function markRead(ids: string[]) {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) });
    setNotifications((prev) => prev.map((n) => (ids.includes(n.id) ? { ...n, isRead: true } : n)));
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const timeAgo = (d: string) => {
    const mins = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-white">Notifications</h1>
          <p className="text-sm text-[#7a7d85] mt-1">
            {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-medium text-[#7a7d85] bg-white/[0.04] border border-white/[0.06] hover:text-white cursor-pointer">
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </button>
        )}
      </div>

      <div className="rounded-xl border border-white/[0.06] bg-[#111214] overflow-hidden">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] mb-4">
              <Inbox className="h-6 w-6 text-[#4e5158]" />
            </div>
            <h3 className="text-[15px] font-medium text-white">No notifications</h3>
            <p className="text-sm text-[#7a7d85] mt-1">You'll see notifications here when something happens</p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {notifications.map((n) => (
              <div key={n.id} className={`flex items-start gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors ${!n.isRead ? "bg-[#5e6ad2]/[0.03]" : ""}`}>
                <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${!n.isRead ? "bg-[#5e6ad2]" : "bg-transparent"}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-sm ${!n.isRead ? "font-semibold text-white" : "font-medium text-[#e8e8e8]"}`}>{n.title}</p>
                    <span className="text-xs text-[#7a7d85] shrink-0">{timeAgo(n.createdAt)}</span>
                  </div>
                  <p className="text-[13px] text-[#7a7d85] mt-0.5">{n.body}</p>
                </div>
                {!n.isRead && (
                  <button className="p-1 rounded-md text-[#7a7d85] hover:text-white hover:bg-white/[0.04] shrink-0 cursor-pointer" onClick={() => markRead([n.id])}>
                    <Check className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
