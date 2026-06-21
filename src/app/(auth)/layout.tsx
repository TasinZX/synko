import Link from "next/link";
import { MessageSquare, Shield, Users, Zap } from "lucide-react";

const features = [
  { icon: MessageSquare, title: "Centralized Inbox", desc: "All Fiverr messages in one place" },
  { icon: Users, title: "Team Collaboration", desc: "Assign conversations to agents" },
  { icon: Shield, title: "Approval Workflow", desc: "Review replies before they're sent" },
  { icon: Zap, title: "Real-time Sync", desc: "Instant updates via Chrome Extension" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-[#08090a]">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-[440px] xl:w-[480px] shrink-0 flex-col justify-between border-r border-white/[0.06] p-10 relative overflow-hidden">
        <div className="absolute -top-32 -left-32 w-80 h-80 bg-[#5e6ad2]/[0.06] rounded-full blur-[100px]" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-[#5e6ad2]/[0.04] rounded-full blur-[100px]" />

        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-2 mb-16">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5e6ad2] text-white font-bold text-xs">
              S
            </div>
            <span className="text-[15px] font-semibold text-white tracking-tight">Synko</span>
          </Link>

          <h1 className="text-[26px] font-bold leading-[1.2] tracking-[-0.02em] text-white mb-2">
            Manage Fiverr Messages
            <br />
            <span className="text-[#4e5158]">With Your Team</span>
          </h1>
          <p className="text-[13px] text-[#7a7d85] leading-relaxed max-w-[320px]">
            The centralized inbox for freelance teams. Assign conversations, approve replies, and never miss a client message.
          </p>
        </div>

        <div className="relative z-10 space-y-3.5">
          {features.map((f) => (
            <div key={f.title} className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.04] border border-white/[0.06]">
                <f.icon className="h-3.5 w-3.5 text-[#7a7d85]" />
              </div>
              <div>
                <p className="text-[13px] font-medium text-[#e8e8e8]">{f.title}</p>
                <p className="text-[11px] text-[#4e5158]">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="relative z-10 text-[11px] text-[#2a2c30]">&copy; {new Date().getFullYear()} Synko</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-[360px] animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5e6ad2] text-white font-bold text-xs">
                S
              </div>
              <span className="text-[15px] font-semibold text-white tracking-tight">Synko</span>
            </Link>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
