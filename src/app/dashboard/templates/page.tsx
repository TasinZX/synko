"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Plus, Copy, Pencil, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";

interface Template { id: string; name: string; content: string; createdAt: string; }

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [content, setContent] = useState("");

  useEffect(() => { fetchTemplates(); }, []);

  async function fetchTemplates() { const res = await fetch("/api/templates"); if (res.ok) setTemplates(await res.json()); }

  async function handleSave() {
    const url = editId ? `/api/templates/${editId}` : "/api/templates";
    const res = await fetch(url, { method: editId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, content }) });
    if (res.ok) { toast.success(editId ? "Template updated" : "Template created"); setOpen(false); setEditId(null); setName(""); setContent(""); fetchTemplates(); }
    else toast.error("Failed to save template");
  }

  async function handleDelete(id: string) { await fetch(`/api/templates/${id}`, { method: "DELETE" }); toast.success("Template deleted"); fetchTemplates(); }
  function handleEdit(t: Template) { setEditId(t.id); setName(t.name); setContent(t.content); setOpen(true); }
  function handleCopy(c: string) { navigator.clipboard.writeText(c); toast.success("Copied to clipboard"); }
  function handleNew() { setEditId(null); setName(""); setContent(""); setOpen(true); }

  const variableHints = ["{{buyer_name}}", "{{order_id}}", "{{delivery_date}}", "{{price}}", "{{gig_title}}"];

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-white">Templates</h1>
          <p className="text-sm text-[#7a7d85] mt-1">Quick reply templates for faster responses</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button onClick={handleNew} className="h-9 gap-1.5 text-sm bg-[#5e6ad2] hover:bg-[#4f5bc4] text-white border-0 px-3.5" />}>
            <Plus className="h-4 w-4" /> New Template
          </DialogTrigger>
          <DialogContent className="max-w-md bg-[#111214] border-white/[0.06]">
            <DialogHeader>
              <DialogTitle className="text-white text-base">{editId ? "Edit Template" : "Create Template"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Name</Label>
                <Input placeholder="e.g. Welcome Message" value={name} onChange={(e) => setName(e.target.value)}
                  className="h-9 text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[13px] text-[#7a7d85]">Content</Label>
                <Textarea placeholder="Type your template..." value={content} onChange={(e) => setContent(e.target.value)} rows={4}
                  className="text-sm bg-white/[0.03] border-white/[0.06] text-[#e8e8e8] placeholder:text-[#4e5158]" />
              </div>
              <div>
                <p className="text-xs text-[#7a7d85] mb-1.5">Variables</p>
                <div className="flex flex-wrap gap-1.5">
                  {variableHints.map((v) => (
                    <button key={v} type="button" className="text-xs bg-white/[0.04] text-[#7a7d85] px-2 py-1 rounded-md hover:bg-white/[0.08] cursor-pointer"
                      onClick={() => setContent((c) => c + " " + v)}>{v}</button>
                  ))}
                </div>
              </div>
              <button onClick={handleSave} className="w-full h-9 rounded-lg bg-[#5e6ad2] text-white text-sm font-medium hover:bg-[#4f5bc4] disabled:opacity-40 cursor-pointer" disabled={!name || !content}>
                {editId ? "Update" : "Create"} Template
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {templates.length === 0 ? (
        <div className="rounded-xl border border-white/[0.06] bg-[#111214] flex flex-col items-center justify-center py-16">
          <FileText className="h-6 w-6 text-[#4e5158] mb-3" />
          <h3 className="text-[15px] font-medium text-white">No templates yet</h3>
          <p className="text-sm text-[#7a7d85] mt-1">Create your first quick reply template</p>
        </div>
      ) : (
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => (
            <div key={t.id} className="rounded-xl border border-white/[0.06] bg-[#111214] px-4 py-3.5 group hover:border-white/[0.12] transition-colors">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-white truncate">{t.name}</h3>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="p-1 rounded-md text-[#7a7d85] hover:text-white cursor-pointer" onClick={() => handleCopy(t.content)}><Copy className="h-3.5 w-3.5" /></button>
                  <button className="p-1 rounded-md text-[#7a7d85] hover:text-white cursor-pointer" onClick={() => handleEdit(t)}><Pencil className="h-3.5 w-3.5" /></button>
                  <button className="p-1 rounded-md text-[#7a7d85] hover:text-red-400 cursor-pointer" onClick={() => handleDelete(t.id)}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
              <p className="text-[13px] text-[#7a7d85] whitespace-pre-wrap line-clamp-3 leading-relaxed">{t.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
