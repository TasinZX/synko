import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, MessageSquare, Users, Shield, Zap, Inbox, Bell } from "lucide-react";
import { InteractiveDemo } from "@/components/landing/interactive-demo";
import { TeamShowcase } from "@/components/landing/team-showcase";
import { PricingSection } from "@/components/landing/pricing-section";
import { BookDemoButton } from "@/components/landing/book-demo-modal";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#08090a]">
      {/* Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/[0.06] bg-[#08090a]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto flex h-14 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5e6ad2] text-white font-bold text-xs">
              S
            </div>
            <span className="text-[15px] font-semibold text-white tracking-tight">Synko</span>
          </div>
          <nav className="hidden sm:flex items-center gap-6">
            <a href="#features" className="text-[13px] text-[#7a7d85] hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="text-[13px] text-[#7a7d85] hover:text-white transition-colors">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm" className="text-[13px] text-[#7a7d85] hover:text-white h-8">
                Log in
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm" className="text-[13px] h-8 bg-[#5e6ad2] hover:bg-[#4f5bc4] text-white border-0 shadow-none">
                Start Free Trial
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 pt-14">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-20 sm:pt-28 lg:pt-36 text-center">
            <div className="inline-flex items-center gap-2 mb-6 px-3 py-1.5 rounded-full bg-[#5e6ad2]/10 border border-[#5e6ad2]/20 text-[12px] text-[#5e6ad2] font-medium">
              <Zap className="h-3 w-3" />
              Now with real-time sync & auto-delivery
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-[-0.03em] leading-[1.1] text-white">
              Manage Fiverr Messages
              <br />
              <span className="text-[#7a7d85]">With Your Entire Team.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-[15px] sm:text-[16px] text-[#7a7d85] leading-relaxed">
              Automatically sync Fiverr conversations, assign agents, approve replies, and collaborate in real time from one powerful inbox.
            </p>
            <div className="mt-8 flex items-center justify-center gap-3">
              <Link href="/register">
                <Button className="h-10 px-5 text-[14px] bg-[#5e6ad2] hover:bg-[#4f5bc4] text-white border-0 shadow-none gap-2">
                  Start Free Trial <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
              <BookDemoButton className="inline-flex items-center justify-center h-10 px-5 text-[14px] font-medium text-[#7a7d85] hover:text-white border border-white/[0.08] hover:border-white/[0.15] rounded-md transition-colors cursor-pointer">
                Book Demo
              </BookDemoButton>
            </div>
          </div>

          <InteractiveDemo />

          {/* Gradient orbs */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -z-10 w-[600px] h-[400px] bg-[#5e6ad2]/[0.08] blur-[120px] rounded-full" />
        </section>

        <TeamShowcase />

        {/* Features */}
        <section id="features" className="max-w-5xl mx-auto px-4 sm:px-6 py-24 sm:py-32">
          <div className="text-center mb-12 sm:mb-16">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white">
              Everything you need to scale
            </h2>
            <p className="mt-3 text-[15px] text-[#7a7d85] max-w-lg mx-auto">
              Built for Fiverr sellers who manage client communication with a team.
            </p>
          </div>
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
            {[
              {
                icon: Inbox,
                title: "Unified Inbox",
                description: "All your Fiverr conversations in one place. Auto-synced via Chrome extension. Never miss a message.",
              },
              {
                icon: Users,
                title: "Team Collaboration",
                description: "Assign conversations to team members. Add internal notes. Coordinate without sharing credentials.",
              },
              {
                icon: Shield,
                title: "Approval Workflow",
                description: "Every reply goes through approval before reaching clients. Full control over what gets sent on Fiverr.",
              },
              {
                icon: Bell,
                title: "Real-time Updates",
                description: "Live sync status, instant notifications, and real-time message delivery tracking.",
              },
            ].map((feature) => (
              <div key={feature.title} className="group rounded-xl border border-white/[0.06] bg-[#111214] p-6 sm:p-7 transition-all hover:border-white/[0.12] hover:bg-[#131518]">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#5e6ad2]/10 mb-4">
                  <feature.icon className="h-4 w-4 text-[#5e6ad2]" />
                </div>
                <h3 className="text-[15px] font-semibold text-white mb-1.5">{feature.title}</h3>
                <p className="text-[13px] text-[#7a7d85] leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <PricingSection />

        {/* Social proof strip */}
        <section className="border-t border-b border-white/[0.06] py-10">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
              {[
                { value: "500+", label: "Active sellers" },
                { value: "50K+", label: "Messages synced" },
                { value: "99.9%", label: "Uptime" },
                { value: "< 2s", label: "Sync speed" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{stat.value}</p>
                  <p className="text-sm text-[#7a7d85] mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="max-w-3xl mx-auto px-4 sm:px-6 py-24 sm:py-32 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-white">
            Ready to scale your Fiverr business?
          </h2>
          <p className="mt-3 text-[15px] text-[#7a7d85] max-w-md mx-auto">
            Start managing your Fiverr messages with your team today. Free to start, no credit card required.
          </p>
          <div className="mt-8">
            <Link href="/register">
              <Button className="h-10 px-6 text-[14px] bg-[#5e6ad2] hover:bg-[#4f5bc4] text-white border-0 shadow-none gap-2">
                Get Started Free <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-5 w-5 items-center justify-center rounded bg-[#5e6ad2] text-white font-bold text-[8px]">S</div>
            <span className="text-[12px] text-[#4e5158]">Synko</span>
          </div>
          <span className="text-[12px] text-[#4e5158]">&copy; {new Date().getFullYear()} Synko. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
