"use client";

import { ArrowRight, FilePlus2, FileText, Files, Search, Star, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Note } from "@/lib/api";
import { cleanSnippet, formatRelativeTime } from "@/lib/format-helpers";
import { useScrollLock } from "@/lib/use-scroll-lock";

interface CommandPaletteProps {
  open: boolean;
  notes: Note[];
  onClose: () => void;
}

export function CommandPalette({ open, notes, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [nowMs, setNowMs] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      setNowMs(Date.now());
      inputRef.current?.focus();
    }, 10);
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const matches = useMemo(() => {
    const term = query.toLowerCase().trim();
    const searchable = notes.filter((n) => !n.isTrashed);
    const list = term
      ? searchable.filter((n) =>
          `${n.title} ${n.category} ${(n.tags ?? []).join(" ")} ${n.formattedContent} ${n.originalContent}`
            .toLowerCase()
            .includes(term)
        )
      : searchable.filter((n) => !n.isArchived);
    return list.slice(0, 7);
  }, [notes, query]);

  if (!open || typeof document === "undefined") return null;

  function go(href: string) {
    onClose();
    router.push(href);
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overscroll-contain bg-[#073B2E]/45 px-4 pt-[12vh] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      onClick={onClose}
    >
      <div
        className="nf-card-elevated scale-in w-full max-w-[580px] overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#E2E8F0] px-4 py-3.5 dark:border-[#1F352E]">
          <Search size={18} className="shrink-0 text-[#6B7280] dark:text-[#9CA3AF]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, categories, or tags…"
            className="min-w-0 flex-1 bg-transparent text-sm text-[#1F2937] outline-none placeholder:text-[#9CA3AF] dark:text-[#F3F4F6] dark:placeholder:text-[#6B7280]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear query"
              className="rounded-md p-1 text-[#6B7280] hover:bg-[#F5F3FF] hover:text-[#1F2937] dark:text-[#9CA3AF] dark:hover:bg-[#1A2E28] dark:hover:text-white"
            >
              <X size={14} />
            </button>
          )}
          <kbd className="rounded-md border border-[#E2E8F0] bg-[#F5F3FF] px-1.5 py-0.5 text-[10px] font-medium text-[#6B7280] dark:border-[#274239] dark:bg-[#0B1412] dark:text-[#9CA3AF]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#9CA3AF]">
            Quick actions
          </div>
          <div className="mb-2 grid gap-1 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => go("/notes/new")}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1F2937] transition hover:bg-[#F5F3FF] dark:text-[#F3F4F6] dark:hover:bg-[#1A2E28]"
            >
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#145A43] text-white">
                <FilePlus2 size={14} />
              </span>
              <span>New note</span>
              <kbd className="ml-auto rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[10px] text-[#6B7280] dark:border-[#274239] dark:bg-[#0B1412] dark:text-[#9CA3AF]">
                N
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => go("/dashboard")}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1F2937] transition hover:bg-[#F5F3FF] dark:text-[#F3F4F6] dark:hover:bg-[#1A2E28]"
            >
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#C9B9FF]/35 text-[#073B2E] dark:bg-[#4C1D95]/45 dark:text-[#C4B5FD]">
                <Files size={14} />
              </span>
              <span>All notes</span>
              <span className="ml-auto text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                {notes.filter((n) => !n.isArchived && !n.isTrashed).length}
              </span>
            </button>
          </div>

          <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#9CA3AF]">
            {query ? "Matching notes" : "Recent notes"}
          </div>
          {matches.length ? (
            <div className="space-y-0.5">
              {matches.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => go(`/notes/${note.id}`)}
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#F5F3FF] dark:hover:bg-[#1A2E28]"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#C9B9FF]/35 text-[#073B2E] dark:bg-[#4C1D95]/45 dark:text-[#C4B5FD]">
                    <FileText size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-[#1F2937] group-hover:text-[#145A43] dark:text-[#F3F4F6] dark:group-hover:text-[#6EE7B7]">
                        {note.title}
                      </span>
                      {note.isFavorite && (
                        <Star size={12} className="shrink-0 fill-[#F59E0B] text-[#F59E0B]" />
                      )}
                    </div>
                    <div className="truncate text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      {cleanSnippet(note.formattedContent) || "Empty note"}
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] text-[#9CA3AF] dark:text-[#6B7280]">
                    {formatRelativeTime(note.updatedAt, nowMs)}
                  </span>
                  <ArrowRight
                    size={14}
                    className="shrink-0 text-[#9CA3AF] opacity-0 transition group-hover:opacity-100 dark:text-[#6EE7B7]"
                  />
                </button>
              ))}
            </div>
          ) : (
            <div className="px-3 py-8 text-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              No notes matching “{query}”.
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
