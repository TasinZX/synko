"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const AVATAR_COLORS = [
  "bg-[#5e6ad2]", "bg-[#30a46c]", "bg-[#a855f7]", "bg-[#f59e0b]",
  "bg-[#3b82f6]", "bg-[#ec4899]", "bg-[#14b8a6]", "bg-[#ef4444]",
];

function getColorForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

interface UserAvatarProps {
  name: string;
  src?: string | null;
  className?: string;
  fallbackClassName?: string;
  variant?: "user" | "client";
}

export function UserAvatar({ name, src, className, fallbackClassName, variant = "user" }: UserAvatarProps) {
  const initials = getInitials(name);
  const colorClass = variant === "client" ? "bg-[#2a2b2e]" : getColorForName(name);

  return (
    <Avatar className={cn("shrink-0", className)}>
      {src && <AvatarImage src={src} alt={name} />}
      <AvatarFallback className={cn(colorClass, "text-white font-medium", fallbackClassName)}>
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
