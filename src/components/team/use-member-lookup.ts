"use client";

import { useEffect, useState } from "react";

interface LookupMember {
  id: string; // TeamMember id (what MemberProfileModal expects)
  user: { id: string; name: string; email: string };
}

/**
 * Fetches the team roster once and exposes helpers to resolve a TeamMember id
 * from a userId / name / email. Used to make member names clickable across the
 * app (Approvals, Activity, Analytics, …) so they open the profile modal.
 */
export function useMemberLookup() {
  const [members, setMembers] = useState<LookupMember[]>([]);

  useEffect(() => {
    fetch("/api/team/members").then((r) => (r.ok ? r.json() : [])).then(setMembers).catch(() => {});
  }, []);

  const byUserId = (id?: string | null) => (id ? members.find((m) => m.user.id === id)?.id ?? null : null);
  const byName = (name?: string | null) => (name ? members.find((m) => m.user.name === name)?.id ?? null : null);
  const byEmail = (email?: string | null) => (email ? members.find((m) => m.user.email === email)?.id ?? null : null);

  return { members, byUserId, byName, byEmail };
}
