"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Link2, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";

interface FiverrAccount {
  id: string;
  fiverrUsername: string;
  isConnected: boolean;
  lastSyncAt: string | null;
  createdAt: string;
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<FiverrAccount[]>([]);
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");

  useEffect(() => { fetchAccounts(); }, []);

  async function fetchAccounts() { const res = await fetch("/api/fiverr-accounts"); if (res.ok) setAccounts(await res.json()); }

  async function handleAdd() {
    const res = await fetch("/api/fiverr-accounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fiverrUsername: username }) });
    if (res.ok) { toast.success("Account linked"); setOpen(false); setUsername(""); fetchAccounts(); }
    else { const data = await res.json(); toast.error(data.error || "Failed to link account"); }
  }

  async function handleRemove(id: string) {
    await fetch("/api/fiverr-accounts", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    toast.success("Account removed"); fetchAccounts();
  }

  const timeAgo = (d: string | null) => {
    if (!d) return "Never";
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
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-white">Fiverr Accounts</h1>
          <p className="text-sm text-[#7a7d85] mt-1">Manage connected Fiverr accounts</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button className="h-9 gap-1.5 text-sm bg-[#5e6ad2] hover:bg-[#4f5bc4] text-white border-0 px-3.5" />}>
            <Plus className="h-4 w-4" /> Link Account
          </DialogTrigger>
          <DialogContent className="bg-[#111214] border-white/[0.06]">
            <DialogHeader>
              <DialogTitle className="text-white text-base">Link Fiverr Account</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Fiverr Username</Label>
                <Input placeholder="e.g. your_fiverr_username" value={username} onChange={(e) => setUsername(e.target.value)}
                  className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]" />
              </div>
              <p className="text-[13px] text-[#7a7d85]">The Chrome Extension will sync messages when you visit fiverr.com.</p>
              <button onClick={handleAdd} className="w-full h-9 rounded-lg bg-[#5e6ad2] text-white text-sm font-medium hover:bg-[#4f5bc4] disabled:opacity-40 cursor-pointer" disabled={!username}>Link Account</button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* How it works */}
      <div className="rounded-xl border border-white/[0.06] bg-[#111214] px-5 py-4">
        <div className="flex items-center gap-8">
          {[
            { step: "1", title: "Link Account", desc: "Add username above" },
            { step: "2", title: "Install Extension", desc: "Chrome Extension + sign in" },
            { step: "3", title: "Auto Sync", desc: "Messages sync automatically" },
          ].map((item) => (
            <div key={item.step} className="flex items-center gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5e6ad2]/10 text-[#5e6ad2] text-sm font-bold">{item.step}</div>
              <div>
                <p className="text-sm font-medium text-white leading-none">{item.title}</p>
                <p className="text-[13px] text-[#7a7d85] mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Linked accounts */}
      <div className="rounded-xl border border-white/[0.06] bg-[#111214]">
        <div className="px-5 py-3 border-b border-white/[0.06]">
          <h3 className="text-[15px] font-semibold text-white">Linked Accounts ({accounts.length})</h3>
        </div>
        {accounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10">
            <Link2 className="h-6 w-6 text-[#4e5158] mb-3" />
            <p className="text-sm text-[#7a7d85]">No accounts linked yet</p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {accounts.map((a) => (
              <div key={a.id} className="flex items-center justify-between px-5 py-3 hover:bg-white/[0.02] transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#30a46c]/10 text-[#30a46c] text-sm font-bold shrink-0">
                    {a.fiverrUsername.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{a.fiverrUsername}</p>
                    <p className="text-[13px] text-[#7a7d85]">Last sync: {timeAgo(a.lastSyncAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`flex items-center gap-1 text-xs font-medium ${a.isConnected ? "text-[#30a46c]" : "text-red-400"}`}>
                    {a.isConnected ? <><CheckCircle className="h-3.5 w-3.5" /> Connected</> : <><XCircle className="h-3.5 w-3.5" /> Offline</>}
                  </span>
                  <button className="p-1 rounded-md text-[#4e5158] hover:text-red-400 hover:bg-red-500/10 cursor-pointer" onClick={() => handleRemove(a.id)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
