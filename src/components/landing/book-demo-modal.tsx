"use client";

import { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { Calendar, Clock, X, Check, ArrowRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const TIME_SLOTS = ["9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"];

function nextWeekdays(count: number) {
  const days: Date[] = [];
  const d = new Date();
  d.setDate(d.getDate() + 1);
  while (days.length < count) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) days.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return days;
}

export function BookDemoButton({ className, children }: { className?: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)} className={className}>
        {children ?? "Book Demo"}
      </button>
      {open && <BookDemoModal onClose={() => setOpen(false)} />}
    </>
  );
}

function BookDemoModal({ onClose }: { onClose: () => void }) {
  const dates = useMemo(() => nextWeekdays(8), []);
  const [step, setStep] = useState<"form" | "success">("form");
  const [date, setDate] = useState<Date | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const valid = name.trim() && /\S+@\S+\.\S+/.test(email) && date && time;

  function submit() {
    if (!valid) return;
    setSubmitting(true);
    // Placeholder: no backend wired yet — simulate scheduling the demo.
    setTimeout(() => {
      setSubmitting(false);
      setStep("success");
    }, 700);
  }

  const fmtDate = (d: Date) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-[101] w-full max-w-lg rounded-2xl border border-white/[0.08] bg-[#111214] shadow-2xl max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute right-4 top-4 text-[#7a7d85] hover:text-white transition-colors cursor-pointer">
          <X className="h-4 w-4" />
        </button>

        {step === "form" ? (
          <div className="p-6">
            <div className="flex items-center gap-2.5 mb-1">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5e6ad2]/10">
                <Calendar className="h-4 w-4 text-[#5e6ad2]" />
              </div>
              <h2 className="text-[17px] font-semibold text-white">Book a demo</h2>
            </div>
            <p className="text-[13px] text-[#7a7d85] mb-5">See how Synko works for your team — 30-minute walkthrough.</p>

            {/* Date */}
            <label className="text-[12px] font-medium text-[#7a7d85] uppercase tracking-wider">Select a date</label>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-2">
              {dates.map((d) => {
                const active = date?.toDateString() === d.toDateString();
                return (
                  <button key={d.toISOString()} onClick={() => setDate(d)}
                    className={cn(
                      "shrink-0 w-14 py-2 rounded-lg border text-center transition-colors cursor-pointer",
                      active ? "border-[#5e6ad2] bg-[#5e6ad2]/10" : "border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05]"
                    )}>
                    <div className="text-[10px] text-[#7a7d85] uppercase">{d.toLocaleDateString("en-US", { weekday: "short" })}</div>
                    <div className={cn("text-[16px] font-semibold", active ? "text-white" : "text-[#e8e8e8]")}>{d.getDate()}</div>
                    <div className="text-[10px] text-[#4e5158]">{d.toLocaleDateString("en-US", { month: "short" })}</div>
                  </button>
                );
              })}
            </div>

            {/* Time */}
            <label className="mt-4 block text-[12px] font-medium text-[#7a7d85] uppercase tracking-wider">Select a time</label>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {TIME_SLOTS.map((t) => {
                const active = time === t;
                return (
                  <button key={t} onClick={() => setTime(t)}
                    className={cn(
                      "py-1.5 rounded-lg border text-[12px] font-medium transition-colors cursor-pointer",
                      active ? "border-[#5e6ad2] bg-[#5e6ad2]/10 text-white" : "border-white/[0.06] bg-white/[0.02] text-[#e8e8e8] hover:bg-white/[0.05]"
                    )}>
                    {t}
                  </button>
                );
              })}
            </div>

            {/* Details */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name"
                className="h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white placeholder:text-[#4e5158] outline-none focus:border-[#5e6ad2]/50" />
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Work email"
                className="h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white placeholder:text-[#4e5158] outline-none focus:border-[#5e6ad2]/50" />
              <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company (optional)"
                className="col-span-2 h-9 px-3 rounded-lg bg-white/[0.03] border border-white/[0.06] text-[13px] text-white placeholder:text-[#4e5158] outline-none focus:border-[#5e6ad2]/50" />
            </div>

            <button onClick={submit} disabled={!valid || submitting}
              className={cn(
                "mt-5 w-full h-10 rounded-lg text-[14px] font-medium transition-colors flex items-center justify-center gap-2",
                valid && !submitting ? "bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] cursor-pointer" : "bg-white/[0.04] text-[#4e5158] cursor-not-allowed"
              )}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Confirm booking <ArrowRight className="h-4 w-4" /></>}
            </button>
          </div>
        ) : (
          <div className="p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#30a46c]/15 mb-4">
              <Check className="h-7 w-7 text-[#30a46c]" />
            </div>
            <h2 className="text-[18px] font-semibold text-white">You&apos;re booked!</h2>
            <p className="text-[13px] text-[#7a7d85] mt-1.5 max-w-sm mx-auto">
              We&apos;ve scheduled your demo. A calendar invite is on its way to <span className="text-[#e8e8e8]">{email}</span>.
            </p>
            <div className="mt-5 inline-flex flex-col gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-5 py-3 text-left">
              <div className="flex items-center gap-2 text-[13px] text-[#e8e8e8]">
                <Calendar className="h-3.5 w-3.5 text-[#5e6ad2]" /> {date && fmtDate(date)}
              </div>
              <div className="flex items-center gap-2 text-[13px] text-[#e8e8e8]">
                <Clock className="h-3.5 w-3.5 text-[#5e6ad2]" /> {time} (30 min)
              </div>
            </div>
            <button onClick={onClose} className="mt-6 w-full h-10 rounded-lg bg-white/[0.04] border border-white/[0.06] text-[14px] font-medium text-[#e8e8e8] hover:bg-white/[0.08] transition-colors cursor-pointer">
              Done
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
