/**
 * In-memory "who is typing" tracker. Entries expire after a few seconds.
 * This lives in process memory — fine for a single-node deployment (our VPS).
 * For multi-instance hosting this would move to Redis/Pusher.
 */
const TTL_MS = 6000;
const store = new Map<string, Map<string, { name: string; exp: number }>>();

export function markTyping(channelId: string, userId: string, name: string) {
  let channel = store.get(channelId);
  if (!channel) { channel = new Map(); store.set(channelId, channel); }
  channel.set(userId, { name, exp: Date.now() + TTL_MS });
}

export function getTyping(channelId: string, excludeUserId: string): string[] {
  const channel = store.get(channelId);
  if (!channel) return [];
  const now = Date.now();
  const names: string[] = [];
  for (const [uid, v] of channel) {
    if (v.exp < now) { channel.delete(uid); continue; }
    if (uid !== excludeUserId) names.push(v.name);
  }
  return names;
}
