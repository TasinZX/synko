"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Tag, Plus, X } from "lucide-react";
import { useInboxStore } from "@/stores/inbox-store";

const TAG_COLORS = [
  "#5e6ad2", "#ec4899", "#f59e0b", "#30a46c",
  "#3b82f6", "#ef4444", "#8b5cf6", "#14b8a6",
];

export function TagManager({ conversationId, currentTags }: {
  conversationId: string;
  currentTags: { tag: { id: string; name: string; color: string } }[];
}) {
  const [newTagName, setNewTagName] = useState("");
  const [selectedColor, setSelectedColor] = useState(TAG_COLORS[0]);
  const [creating, setCreating] = useState(false);
  const { tags, fetchTags, fetchConversation } = useInboxStore();

  async function toggleTag(tagId: string) {
    await fetch(`/api/conversations/${conversationId}/tags`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tagId }),
    });
    fetchConversation(conversationId);
  }

  async function createAndAdd() {
    if (!newTagName.trim() || creating) return;
    setCreating(true);
    try {
      const res = await fetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newTagName.trim(), color: selectedColor }),
      });
      if (res.ok) {
        const tag = await res.json();
        await toggleTag(tag.id);
        await fetchTags();
        setNewTagName("");
      }
    } finally {
      setCreating(false);
    }
  }

  const currentTagIds = new Set(currentTags.map((t) => t.tag.id));

  return (
    <Popover>
      <PopoverTrigger
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-white/[0.03] border border-white/[0.06] px-2.5 h-7 text-[11px] font-medium text-[#7a7d85] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
      >
        <Tag className="h-3 w-3" />
        Tags
      </PopoverTrigger>
      <PopoverContent className="w-56 p-3 bg-[#111214] border-white/[0.06]" align="start">
        <div className="space-y-3">
          <p className="text-[11px] font-medium text-[#4e5158]">Manage tags</p>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tags.map((tag) => {
                const active = currentTagIds.has(tag.id);
                return (
                  <button
                    key={tag.id}
                    className="px-2 py-0.5 rounded text-[10px] font-medium transition-colors cursor-pointer"
                    style={active
                      ? { backgroundColor: tag.color + "25", color: tag.color }
                      : { backgroundColor: "transparent", color: "#7a7d85", border: `1px solid ${tag.color}40` }
                    }
                    onClick={() => toggleTag(tag.id)}
                  >
                    <span className="flex items-center gap-1">
                      {tag.name}
                      {active && <X className="h-2.5 w-2.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="border-t border-white/[0.06] pt-2 space-y-2">
            <Input
              placeholder="New tag name..."
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              className="h-7 text-[11px] bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]"
              onKeyDown={(e) => e.key === "Enter" && createAndAdd()}
            />
            <div className="flex gap-1">
              {TAG_COLORS.map((color) => (
                <button
                  key={color}
                  className="h-4 w-4 rounded-full border-2 transition-all cursor-pointer"
                  style={{
                    backgroundColor: color,
                    borderColor: selectedColor === color ? "white" : "transparent",
                    transform: selectedColor === color ? "scale(1.15)" : "scale(1)",
                  }}
                  onClick={() => setSelectedColor(color)}
                />
              ))}
            </div>
            <button
              className="w-full h-6 flex items-center justify-center gap-1 rounded-md bg-[#5e6ad2] text-white text-[11px] font-medium hover:bg-[#4f5bc4] disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              onClick={createAndAdd}
              disabled={!newTagName.trim() || creating}
            >
              <Plus className="h-3 w-3" />
              Create & Add
            </button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
