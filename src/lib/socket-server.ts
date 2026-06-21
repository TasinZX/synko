/**
 * Real-time transport stub.
 *
 * The app runs on Next.js serverless routes where a long-lived Socket.IO
 * server can't be held in memory, so these emit helpers are intentional
 * no-ops. They keep a stable interface for call sites; live updates are
 * handled via client-side polling. Swap this module for a real transport
 * (e.g. Pusher/Ably) without touching the API routes.
 */

export function emitToTeam(_teamId: string, _event: string, _data: unknown) {
  // no-op
}

export function emitToConversation(_conversationId: string, _event: string, _data: unknown) {
  // no-op
}
