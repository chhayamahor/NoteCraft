"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Code2,
  Eye,
  FileText,
  FolderOpen,
  PencilLine,
  Plus,
  Star,
  Tag,
  X,
} from "lucide-react";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { FormattedContent } from "@/components/formatted-content";
import { RichEditor } from "@/components/rich-editor";
import { useToast } from "@/components/toast";
import { notifyNotesChanged } from "@/components/workspace";
import { api, getErrorMessage, Note } from "@/lib/api";
import { DEFAULT_CATEGORIES, readTimeLabel, wordCount } from "@/lib/format-helpers";

const SAMPLE_TITLE = "Q4 Product Launch Sync";
const SAMPLE_CATEGORY = "Meetings";
const SAMPLE_TAGS = ["q4", "roadmap", "launch"];
const SAMPLE_CONTENT = `q4 product launch sync

agenda:
review onboarding metrics
finalize mobile roadmap

we discussed faster signup flow and cleaner empty states

decisions:
1) ship the new dashboard layout on friday
2) keep automatic note formatting deterministic

action items:
maya to update api error messages
alex to verify responsive spacing on mobile`;

export function NoteEditor({ note }: { note?: Note }) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.originalContent ?? "");
  const [category, setCategory] = useState(note?.category ?? "General");
  const [tags, setTags] = useState<string[]>(note?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [isFavorite, setIsFavorite] = useState(note?.isFavorite ?? false);
  const [syncVersion, setSyncVersion] = useState(0);

  const [preview, setPreview] = useState(note ? note.formattedContent : "");
  const [mobilePane, setMobilePane] = useState<"write" | "preview">("write");
  const [previewRaw, setPreviewRaw] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { toast } = useToast();

  function addTag(raw: string) {
    const clean = raw.trim().replace(/^#/, "");
    if (!clean) return;
    if (tags.length >= 12) return;
    if (tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTagInput("");
      return;
    }
    setTags((prev) => [...prev, clean]);
    setTagInput("");
  }

  function removeTag(tagToRemove: string) {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  }

  async function requestPreview() {
    setError("");
    if (!title.trim() || !content.trim()) {
      const msg = "Add a title and some note content before previewing.";
      setError(msg);
      toast.error(msg);
      return;
    }
    setPreviewing(true);
    try {
      const { data } = await api.post<{ formattedContent: string }>("/format/preview", {
        content,
      });
      setPreview(data.formattedContent);
      setMobilePane("preview");
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setPreviewing(false);
    }
  }

  async function showPreview(event: FormEvent) {
    event.preventDefault();
    await requestPreview();
  }

  async function saveNote() {
    setError("");
    if (!title.trim() || !content.trim()) {
      const msg = "Add both a title and note content before saving.";
      setError(msg);
      toast.error(msg);
      return;
    }
    setSaving(true);
    const minFeedbackDelay = new Promise((resolve) => setTimeout(resolve, 480));
    try {
      const payload = {
        title: title.trim(),
        originalContent: content,
        category: category.trim() || "General",
        tags,
        isFavorite,
      };
      const [response] = await Promise.all([
        note
          ? api.put<Note>(`/notes/${note.id}`, payload)
          : api.post<Note>("/notes", payload),
        minFeedbackDelay,
      ]);
      notifyNotesChanged();
      toast.success(note ? "Note updated successfully" : "Note created successfully");
      router.push(`/notes/${response.data.id}?formatted=1`);
    } catch (reason) {
      const msg = getErrorMessage(reason);
      setError(msg);
      toast.error(msg);
      setSaving(false);
    }
  }

  function toggleFavoriteFlag() {
    const next = !isFavorite;
    setIsFavorite(next);
    if (next) {
      toast.success("Added to favorites");
    } else {
      toast.info("Removed from favorites");
    }
  }

  function loadExample() {
    setTitle(SAMPLE_TITLE);
    setCategory(SAMPLE_CATEGORY);
    setTags(SAMPLE_TAGS);
    setContent(SAMPLE_CONTENT);
    setSyncVersion((v) => v + 1);
    setError("");
    toast.info("Sample note loaded");
  }

  const words = wordCount(content);

  return (
    <section className="fade-in">
      {/* Top Action Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={note ? `/notes/${note.id}` : "/dashboard"}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#6B7280] transition hover:text-[#1F2937] dark:text-[#9CA3AF] dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          {note ? "Back to note" : "Back to dashboard"}
        </Link>

        <div className="flex items-center gap-2">
          {!note && !content.trim() && (
            <button
              type="button"
              onClick={loadExample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#145A43] transition hover:border-[#145A43]/40 hover:bg-[#F5F3FF] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#6EE7B7] dark:hover:bg-[#1A2E28]"
            >
              <FileText size={14} /> Try sample note
            </button>
          )}
          <button
            type="button"
            onClick={toggleFavoriteFlag}
            aria-pressed={isFavorite}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              isFavorite
                ? "border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#B45309] dark:text-[#FBBF24]"
                : "border-[#E2E8F0] bg-white text-[#6B7280] hover:text-[#1F2937] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#9CA3AF] dark:hover:text-white"
            }`}
          >
            <Star size={14} className={isFavorite ? "fill-[#F59E0B] text-[#F59E0B]" : ""} />
            {isFavorite ? "Favorited" : "Favorite"}
          </button>
          <span className="hidden items-center gap-1.5 rounded-full bg-[#C9B9FF]/35 px-3 py-1.5 text-xs font-semibold text-[#073B2E] dark:bg-[#4C1D95]/40 dark:text-[#C4B5FD] sm:inline-flex">
            <CheckCircle2 size={13} className="text-[#145A43] dark:text-[#6EE7B7]" /> Auto-formatted on save
          </span>
        </div>
      </div>

      {/* Subtle Formatting-in-progress Banner */}
      {saving && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 flex items-center gap-3 rounded-2xl border border-[#C9B9FF] bg-white px-4 py-3 text-sm text-[#1F2937]"
        >
          <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[#C9B9FF] border-t-[#145A43]" />
          <div>
            <span className="font-semibold text-[#145A43]">Formatting your note…</span>{" "}
            <span className="text-[#6B7280]">
              Organizing headings, whitespace, bullet points, and paragraphs.
            </span>
          </div>
        </div>
      )}

      {/* Header & Mobile Pane Toggle */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#145A43] dark:text-[#6EE7B7]">
            {note ? "Edit Note" : "Create Note"}
          </p>
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.025em] text-[#1F2937] dark:text-[#F9FAFB] sm:text-[32px]">
            {note ? "Refine your note" : "Write something new"}
          </h1>
        </div>

        {preview && (
          <div className="grid grid-cols-2 rounded-xl border border-[#E2E8F0] bg-white p-1 xl:hidden">
            <button
              type="button"
              onClick={() => setMobilePane("write")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mobilePane === "write"
                  ? "bg-[#145A43] text-white"
                  : "text-[#6B7280] hover:text-[#1F2937]"
              }`}
            >
              <PencilLine size={13} /> Editor
            </button>
            <button
              type="button"
              onClick={() => setMobilePane("preview")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mobilePane === "preview"
                  ? "bg-[#145A43] text-white"
                  : "text-[#6B7280] hover:text-[#1F2937]"
              }`}
            >
              <Eye size={13} /> Formatted
            </button>
          </div>
        )}
      </div>

      <div
        className={`grid gap-6 ${preview ? "xl:grid-cols-[1.08fr_0.92fr] xl:items-start" : ""}`}
      >
        <form
          onSubmit={showPreview}
          className={preview && mobilePane === "preview" ? "hidden xl:block" : "block"}
        >
          <div className="nf-card-elevated overflow-hidden rounded-2xl">
            {/* Title Input */}
            <div className="border-b border-[#E2E8F0] px-5 py-4 dark:border-[#1F352E] sm:px-7 sm:py-5">
              <label
                htmlFor="note-title"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#9CA3AF]"
              >
                Title
              </label>
              <input
                id="note-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
                placeholder="Untitled note…"
                className="w-full border-0 bg-transparent text-2xl font-bold tracking-[-0.02em] text-[#1F2937] outline-none placeholder:text-[#9CA3AF] dark:text-[#F9FAFB] dark:placeholder:text-[#6B7280] sm:text-[28px]"
              />
            </div>

            {/* Category & Tags Bar */}
            <div className="grid gap-4 border-b border-[#E2E8F0] bg-[#F5F3FF]/60 px-5 py-4 dark:border-[#1F352E] dark:bg-[#0F1B17] sm:grid-cols-[200px_1fr] sm:px-7">
              <div>
                <label
                  htmlFor="note-category"
                  className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B7280] dark:text-[#9CA3AF]"
                >
                  <FolderOpen size={12} /> Category
                </label>
                <select
                  id="note-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="min-h-[38px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F2937] outline-none transition focus:border-[#145A43] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#F3F4F6] dark:focus:border-[#10B981]"
                >
                  {Array.from(new Set([...DEFAULT_CATEGORIES, category])).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="note-tag-input"
                  className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B7280] dark:text-[#9CA3AF]"
                >
                  <Tag size={12} /> Tags
                </label>
                <div className="flex min-h-[38px] flex-wrap items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1 focus-within:border-[#145A43] dark:border-[#1F352E] dark:bg-[#12201C] dark:focus-within:border-[#10B981]">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-md bg-[#C9B9FF]/35 px-2 py-0.5 text-[11px] font-semibold text-[#073B2E] dark:bg-[#4C1D95]/45 dark:text-[#C4B5FD]"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                        className="rounded hover:text-[#145A43] dark:hover:text-white"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                  <input
                    id="note-tag-input"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addTag(tagInput);
                      } else if (e.key === "Backspace" && !tagInput && tags.length > 0) {
                        removeTag(tags[tags.length - 1]);
                      }
                    }}
                    placeholder={tags.length ? "Add tag…" : "Add tags (press Enter)…"}
                    className="min-w-[120px] flex-1 bg-transparent text-xs text-[#1F2937] outline-none placeholder:text-[#9CA3AF] dark:text-[#F3F4F6] dark:placeholder:text-[#6B7280]"
                  />
                  {tagInput.trim() && (
                    <button
                      type="button"
                      onClick={() => addTag(tagInput)}
                      aria-label="Add tag"
                      className="grid h-6 w-6 place-items-center rounded-md bg-[#C9B9FF]/35 text-[#073B2E] hover:bg-[#145A43] hover:text-white"
                    >
                      <Plus size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Rich Editor Body */}
            <div className="px-5 py-5 sm:px-7 sm:py-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                  Note Content
                </span>
                <div className="flex items-center gap-2 text-xs font-medium text-[#6B7280]">
                  <span>{words} words</span>
                  <span>·</span>
                  <span>{readTimeLabel(content)}</span>
                  <span className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline">
                    {content.length.toLocaleString()} / 50,000
                  </span>
                </div>
              </div>

              <RichEditor
                value={content}
                syncVersion={syncVersion}
                onChange={setContent}
                onShortcutPreview={() => void requestPreview()}
                placeholder="Start writing… Use the toolbar for headings, bullet lists, and numbered lists, or jot down rough notes and let NoteCraft organize them on save."
              />

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="hidden text-xs text-[#6B7280] sm:inline">
                  Tip: Press{" "}
                  <kbd className="rounded border border-[#E2E8F0] bg-[#F5F3FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#1F2937]">
                    Ctrl+Enter
                  </kbd>{" "}
                  to preview formatting
                </span>

                <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="submit"
                    disabled={previewing || saving}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#1F2937] transition hover:border-[#145A43]/40 hover:bg-[#F5F3FF] disabled:opacity-60 dark:border-[#1F352E] dark:bg-[#172924] dark:text-[#F3F4F6] dark:hover:bg-[#1F352E] sm:w-auto"
                  >
                    <Eye size={15} />
                    {previewing ? "Previewing…" : "Preview formatting"}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void saveNote()}
                    className="nf-primary-shadow inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#145A43] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0D4935] disabled:opacity-70 sm:w-auto"
                  >
                    {saving ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Formatting your note…
                      </>
                    ) : (
                      <>
                        <Check size={16} />
                        {note ? "Save & Format Changes" : "Save & Format Note"}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Live Formatted Preview Panel */}
        {preview && (
          <div
            className={`nf-card-elevated fade-in overflow-hidden rounded-2xl ${
              mobilePane === "write" ? "hidden xl:block" : "block"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F5F3FF]/70 px-5 py-4 dark:border-[#1F352E] dark:bg-[#0F1B17] sm:px-6">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#10B981]/12 text-[#10B981]">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#1F2937] dark:text-[#F3F4F6]">
                    Formatted Preview
                  </h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Auto-organized output on save
                  </p>
                </div>
              </div>

              <div className="flex items-center rounded-xl border border-[#E2E8F0] bg-white p-0.5 dark:border-[#1F352E] dark:bg-[#12201C]">
                <button
                  type="button"
                  onClick={() => setPreviewRaw(false)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    !previewRaw
                      ? "bg-[#145A43] text-white"
                      : "text-[#6B7280] hover:text-[#1F2937] dark:text-[#9CA3AF] dark:hover:text-white"
                  }`}
                >
                  <FileText size={12} /> Styled
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewRaw(true)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    previewRaw
                      ? "bg-[#145A43] text-white"
                      : "text-[#6B7280] hover:text-[#1F2937] dark:text-[#9CA3AF] dark:hover:text-white"
                  }`}
                >
                  <Code2 size={12} /> Markdown
                </button>
              </div>
            </div>

            <div className="max-h-[540px] overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
              {title.trim() && (
                <h3 className="mb-4 text-[22px] font-bold leading-tight tracking-[-0.02em] text-[#1F2937] dark:text-[#F9FAFB]">
                  {title}
                </h3>
              )}
              {previewRaw ? (
                <pre className="whitespace-pre-wrap rounded-xl border border-[#E2E8F0] bg-[#F5F3FF] p-4 font-mono text-xs leading-6 text-[#1F2937] dark:border-[#1F352E] dark:bg-[#0F1B17] dark:text-[#E5E7EB]">
                  {preview}
                </pre>
              ) : (
                <FormattedContent content={preview} compact />
              )}
            </div>

            <div className="flex flex-col-reverse gap-2.5 border-t border-[#E2E8F0] bg-[#F5F3FF]/70 px-5 py-3.5 dark:border-[#1F352E] dark:bg-[#0F1B17] sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <button
                type="button"
                onClick={() => {
                  setMobilePane("write");
                  setPreview("");
                }}
                className="text-center text-xs font-semibold text-[#6B7280] transition hover:text-[#1F2937] dark:text-[#9CA3AF] dark:hover:text-white"
              >
                Hide preview
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveNote()}
                className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-xl bg-[#145A43] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0D4935] disabled:opacity-60"
              >
                <Check size={14} />
                {saving ? "Formatting your note…" : "Save Formatted Note"}
              </button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#EF4444]"
        >
          {error}
        </p>
      )}
    </section>
  );
}
