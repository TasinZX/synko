"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/stores/auth-store";
import { ArrowRight } from "lucide-react";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [teamName, setTeamName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { setUser } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, teamName }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setUser(data.user);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-white">Create your account</h1>
        <p className="text-[13px] text-[#7a7d85] mt-1.5">Get started with your team in seconds</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-[#e5484d]/10 px-3 py-2.5 text-[13px] text-[#e5484d] border border-[#e5484d]/20">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-[12px] font-medium text-[#7a7d85]">Full Name</Label>
            <Input
              id="name"
              placeholder="John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 text-[13px] bg-white/[0.03] border-white/[0.08] focus:border-[#5e6ad2]/50 focus:bg-white/[0.05] transition-colors text-white placeholder:text-[#4e5158]"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="teamName" className="text-[12px] font-medium text-[#7a7d85]">Team Name</Label>
            <Input
              id="teamName"
              placeholder="My Agency"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="h-9 text-[13px] bg-white/[0.03] border-white/[0.08] focus:border-[#5e6ad2]/50 focus:bg-white/[0.05] transition-colors text-white placeholder:text-[#4e5158]"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-[12px] font-medium text-[#7a7d85]">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-9 text-[13px] bg-white/[0.03] border-white/[0.08] focus:border-[#5e6ad2]/50 focus:bg-white/[0.05] transition-colors text-white placeholder:text-[#4e5158]"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-[12px] font-medium text-[#7a7d85]">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Min 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-9 text-[13px] bg-white/[0.03] border-white/[0.08] focus:border-[#5e6ad2]/50 focus:bg-white/[0.05] transition-colors text-white placeholder:text-[#4e5158]"
            minLength={8}
            required
          />
        </div>

        <Button
          type="submit"
          className="w-full h-9 font-medium text-[13px] gap-2 mt-1 cursor-pointer bg-[#5e6ad2] hover:bg-[#4f5bc4] text-white border-0"
          disabled={loading}
        >
          {loading ? "Creating account..." : "Create account"}
          {!loading && <ArrowRight className="h-3.5 w-3.5" />}
        </Button>
      </form>

      <div className="mt-6 text-center">
        <p className="text-[13px] text-[#4e5158]">
          Already have an account?{" "}
          <Link href="/login" className="text-[#5e6ad2] hover:text-[#7c85e0] font-medium transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
