"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { StickyNote } from "lucide-react";
import { useInboxStore } from "@/stores/inbox-store";

export function NoteInput({ conversationId }: { conversationId: string }) {
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const { addNote } = useInboxStore();

  async function handleAdd() {
    if (!content.trim() || sending) return;
    setSending(true);
    await addNote(conversationId, content.trim());
    setContent("");
    setSending(false);
  }

  return (
    <div className="p-3 border-t border-[#f59e0b]/10 bg-[#f59e0b]/[0.02]">
      <div className="flex gap-2">
        <Textarea
          placeholder="Add an internal note..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleAdd();
            }
          }}
          className="min-h-[40px] max-h-[80px] resize-none bg-transparent border-[#f59e0b]/15 text-[13px] text-[#e8e8e8] placeholder:text-[#4e5158] focus:border-[#f59e0b]/30 rounded-lg"
          rows={2}
        />
        <button
          onClick={handleAdd}
          disabled={!content.trim() || sending}
          className="shrink-0 self-end h-7 w-7 flex items-center justify-center rounded-md bg-[#f59e0b]/10 border border-[#f59e0b]/20 text-[#f59e0b] hover:bg-[#f59e0b]/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <StickyNote className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
