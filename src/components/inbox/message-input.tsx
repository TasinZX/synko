"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Send, FileText } from "lucide-react";
import { useInboxStore } from "@/stores/inbox-store";

export function MessageInput({ conversationId }: { conversationId: string }) {
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const { sendMessage, submitDraft, currentUser } = useInboxStore();

  const isOwnerOrManager = currentUser?.role === "OWNER" || currentUser?.role === "MANAGER";

  async function handleDraft() {
    if (!content.trim() || sending) return;
    setSending(true);
    await submitDraft(conversationId, content.trim());
    setContent("");
    setSending(false);
  }

  async function handleDirect() {
    if (!content.trim() || sending) return;
    setSending(true);
    await sendMessage(conversationId, content.trim());
    setContent("");
    setSending(false);
  }

  return (
    <div className="border-t border-white/[0.06] p-3">
      <div className="flex gap-2 items-end">
        <Textarea
          placeholder="Write a reply…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleDraft();
            }
          }}
          className="min-h-[44px] max-h-[120px] resize-none flex-1 bg-white/[0.03] border-white/[0.06] text-sm text-[#e8e8e8] placeholder:text-[#4e5158] focus:border-white/[0.12] rounded-lg"
          rows={2}
        />
        <div className="flex flex-col gap-1 shrink-0">
          {isOwnerOrManager && (
            <button
              onClick={handleDirect}
              disabled={!content.trim() || sending}
              className="h-8 w-8 flex items-center justify-center rounded-md bg-white/[0.04] border border-white/[0.06] text-[#7a7d85] hover:text-white hover:bg-white/[0.08] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title="Log as sent (does not auto-send to Fiverr)"
            >
              <FileText className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={handleDraft}
            disabled={!content.trim() || sending}
            className="h-8 w-8 flex items-center justify-center rounded-md bg-[#5e6ad2] text-white hover:bg-[#4f5bc4] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Submit for approval"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
