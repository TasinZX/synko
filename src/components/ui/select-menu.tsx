"use client";

import { useState, useRef, useLayoutEffect, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectMenuProps {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  align?: "start" | "end";
  className?: string;
}

/**
 * A lightweight dropdown select whose menu renders in a portal anchored to the
 * trigger. Using a portal means the menu can never be clipped by a parent's
 * `overflow-hidden` or sit behind a sibling card — it always layers on top.
 */
export function SelectMenu({ value, options, onChange, align = "end", className }: SelectMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    setCoords({ top: r.bottom + 4, left: align === "end" ? r.right : r.left, width: r.width });
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium text-[#e8e8e8] bg-white/[0.04] border border-white/[0.06] hover:bg-white/[0.08] transition-colors cursor-pointer",
          className
        )}
      >
        {value}
        <ChevronDown className="h-3 w-3 text-[#4e5158]" />
      </button>
      {open && coords && createPortal(
        <>
          <div className="fixed inset-0 z-[100]" onClick={() => setOpen(false)} />
          <div
            className="fixed z-[101] min-w-[150px] rounded-lg border border-white/[0.08] bg-[#1a1c20] shadow-xl py-1"
            style={{
              top: coords.top,
              ...(align === "end"
                ? { left: coords.left, transform: "translateX(-100%)" }
                : { left: coords.left }),
            }}
          >
            {options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => { onChange(opt); setOpen(false); }}
                className={cn(
                  "flex items-center justify-between gap-3 w-full text-left px-3 py-1.5 text-[13px] hover:bg-white/[0.06] transition-colors cursor-pointer",
                  opt === value ? "text-[#5e6ad2] font-medium" : "text-[#e8e8e8]"
                )}
              >
                {opt}
                {opt === value && <Check className="h-3.5 w-3.5" />}
              </button>
            ))}
          </div>
        </>,
        document.body
      )}
    </>
  );
}
