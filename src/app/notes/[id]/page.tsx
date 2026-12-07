"use client";

import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  FileText,
  PencilLine,
  RotateCcw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormattedContent } from "@/components/formatted-content";
import { Loading } from "@/components/loading";
import { useToast } from "@/components/toast";
import { notifyNotesChanged, Workspace } from "@/components/workspace";
import { api, getErrorMessage, Note } from "@/lib/api";
import {
  formatLongDate,
  formatRelativeTime,
  getCategoryStyle,
  readTimeLabel,
  wordCount,
} from "@/lib/format-helpers";

function NoteDetails() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const justFormatted = searchParams.get("formatted") === "1";

  const router = useRouter();
  const [note, setNote] = useState<Note | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"formatted" | "original">("formatted");
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    api
      .get<Note>(`/notes/${id}`)
      .then(({ data }) => {
        setNowMs(Date.now());
        setNote(data);
      })
      .catch((reason: unknown) => setError(getErrorMessage(reason)));
  }, [id]);

  async function toggleFavorite() {
    if (!note) return;
    const nextValue = !note.isFavorite;
    setNote({ ...note, isFavorite: nextValue });
    try {
      const { data } = await api.put<Note>(`/notes/${note.id}`, {
        isFavorite: nextValue,
      });
      setNote(data);
      notifyNotesChanged();
      if (nextValue) {
        toast.success("Added to favorites");
      } else {
        toast.info("Removed from favorites");
      }
    } catch (reason) {
      setNote(note);
      const msg = getErrorMessage(reason);
      setError(msg);
      toast.error(msg);
    }
  }

  async function toggleArchive() {
    if (!note) return;
    const nextValue = !note.isArchived;
    setNote({ ...note, isArchived: nextValue });
    try {
      const { data } = await api.put<Note>(`/notes/${note.id}`, {
        isArchived: nextValue,
      });
      setNote(data);
      notifyNotesChanged();
      toast.success(
        nextValue ? "Note archived" : "Note restored from archive"
      );
    } catch (reason) {
      setNote(note);
      const msg = getErrorMessage(reason);
      setError(msg);
      toast.error(msg);
    }
  }

  async function copyContent() {
    if (!note) return;
    const text = tab === "formatted" ? note.formattedContent : note.originalContent;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }

  async function restoreFromTrash() {
    if (!note) return;
    try {
      const { data } = await api.put<Note>(`/notes/${note.id}`, {
        isTrashed: false,
      });
      setNote(data);
      notifyNotesChanged();
      toast.success("Note restored from Trash");
    } catch (reason) {
      const msg = getErrorMessage(reason);
      setError(msg);
      toast.error(msg);
    }
  }

  async function deleteNote() {
    if (!note) return;
    setDeleting(true);
    const permanent = note.isTrashed;
    try {
      await api.delete(`/notes/${note.id}${permanent ? "?permanent=true" : ""}`);
      notifyNotesChanged();
      toast.success(permanent ? "Note permanently deleted" : "Note moved to Trash");
      router.replace(permanent ? "/dashboard?view=trash" : "/dashboard");
    } catch (reason) {
      const msg = getErrorMessage(reason);
      setError(msg);
      toast.error(msg);
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  return (
    <Workspace>
      {error ? (
        <div className="nf-card-elevated mx-auto max-w-[540px] rounded-2xl p-8 text-center">
          <p role="alert" className="text-sm font-medium text-[#EF4444]">
            {error}
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#145A43] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0D4935]"
          >
            <ArrowLeft size={15} /> Back to dashboard
          </Link>
        </div>
      ) : !note ? (
        <Loading label="Opening your note…" />
      ) : (
        <article className="fade-in mx-auto max-w-[840px]">
          {/* Top Action Bar */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Link
              href={note.isTrashed ? "/dashboard?view=trash" : "/dashboard"}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#6B7280] transition hover:text-[#1F2937] dark:text-[#9CA3AF] dark:hover:text-white"
            >
              <ArrowLeft size={16} /> {note.isTrashed ? "Trash" : "All notes"}
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              {!note.isTrashed && (
                <>
                  <button
                    type="button"
                    onClick={() => void toggleFavorite()}
                    aria-pressed={note.isFavorite}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      note.isFavorite
                        ? "border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#B45309] dark:text-[#FBBF24]"
                        : "border-[#E2E8F0] bg-white text-[#6B7280] hover:text-[#1F2937] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#9CA3AF] dark:hover:text-white"
                    }`}
                  >
                    <Star
                      size={14}
                      className={note.isFavorite ? "fill-[#F59E0B] text-[#F59E0B]" : ""}
                    />
                    {note.isFavorite ? "Favorited" : "Favorite"}
                  </button>

                  <button
                    type="button"
                    onClick={() => void toggleArchive()}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#1F2937] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#9CA3AF] dark:hover:bg-[#1A2E28] dark:hover:text-white"
                  >
                    {note.isArchived ? (
                      <>
                        <ArchiveRestore size={14} /> Restore
                      </>
                    ) : (
                      <>
                        <Archive size={14} /> Archive
                      </>
                    )}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={copyContent}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#1F2937] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#9CA3AF] dark:hover:bg-[#1A2E28] dark:hover:text-white"
              >
                {copied ? (
                  <>
                    <Check size={14} className="text-[#10B981]" /> Copied
                  </>
                ) : (
                  <>
                    <Copy size={14} /> Copy
                  </>
                )}
              </button>

              {note.isTrashed ? (
                <button
                  type="button"
                  onClick={() => void restoreFromTrash()}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#145A43] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0D4935]"
                >
                  <RotateCcw size={14} /> Restore
                </button>
              ) : (
                <Link
                  href={`/notes/${note.id}/edit`}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#145A43] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0D4935]"
                >
                  <PencilLine size={14} /> Edit
                </Link>
              )}

              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                aria-label={note.isTrashed ? "Delete permanently" : "Move to Trash"}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#EF4444]/30 bg-white px-3 py-2 text-xs font-semibold text-[#EF4444] transition hover:bg-[#EF4444]/10 dark:bg-[#12201C]"
              >
                <Trash2 size={14} /> {note.isTrashed ? "Delete forever" : "Delete"}
              </button>
            </div>
          </div>

          {/* Post-Save Auto-Formatted Confirmation Banner */}
          {justFormatted && !bannerDismissed && (
            <div
              role="status"
              className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-3.5 text-sm text-[#1F2937]"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#10B981]" />
                <div>
                  <span className="font-semibold text-[#047857]">
                    Note automatically formatted!
                  </span>{" "}
                  <span className="text-[#6B7280]">
                    Headings, whitespace, bullet points, numbered lists, and paragraphs were organized on save. You can switch to &ldquo;Original Draft&rdquo; anytime.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss message"
                className="rounded-lg p-1 text-[#6B7280] hover:bg-white hover:text-[#1F2937]"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* Main Note Card */}
          <div className="nf-card-elevated overflow-hidden rounded-2xl">
            <div className="border-b border-[#E2E8F0] px-5 py-6 dark:border-[#1F352E] sm:px-9 sm:py-8">
              <div className="mb-5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/10 px-3 py-1 text-xs font-semibold text-[#047857] dark:text-[#6EE7B7]">
                    <CheckCircle2 size={13} /> Automatically formatted
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getCategoryStyle(
                      note.category || "General"
                    )}`}
                  >
                    {note.category || "General"}
                  </span>
                  {note.isTrashed && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#EF4444]/30 bg-[#EF4444]/10 px-2.5 py-1 text-xs font-semibold text-[#EF4444]">
                      <Trash2 size={12} /> In Trash
                    </span>
                  )}
                  {note.isArchived && !note.isTrashed && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F5F3FF] px-2.5 py-1 text-xs font-semibold text-[#6B7280] dark:border-[#1F352E] dark:bg-[#172924] dark:text-[#9CA3AF]">
                      <Archive size={12} /> Archived
                    </span>
                  )}
                </div>

                <div className="grid w-full grid-cols-2 rounded-xl border border-[#E2E8F0] bg-[#F5F3FF] p-1 dark:border-[#1F352E] dark:bg-[#0B1412] sm:flex sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setTab("formatted")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      tab === "formatted"
                        ? "bg-[#145A43] text-white shadow-2xs"
                        : "text-[#6B7280] hover:text-[#1F2937] dark:text-[#9CA3AF] dark:hover:text-white"
                    }`}
                  >
                    <CheckCircle2 size={12} /> Formatted
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("original")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      tab === "original"
                        ? "bg-[#145A43] text-white shadow-2xs"
                        : "text-[#6B7280] hover:text-[#1F2937] dark:text-[#9CA3AF] dark:hover:text-white"
                    }`}
                  >
                    <FileText size={12} /> Original Draft
                  </button>
                </div>
              </div>

              <h1 className="text-[28px] font-bold leading-[1.2] tracking-[-0.025em] text-[#1F2937] dark:text-[#F9FAFB] sm:text-[36px]">
                {note.title}
              </h1>

              {(note.tags ?? []).length > 0 && (
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {note.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg border border-[#C9B9FF]/60 bg-[#F5F3FF] px-2.5 py-0.5 text-xs font-medium text-[#073B2E] dark:border-[#4C1D95]/50 dark:bg-[#1E1B2E] dark:text-[#C4B5FD]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={13} /> Created {formatLongDate(note.createdAt)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 size={13} /> Updated {formatRelativeTime(note.updatedAt, nowMs)}
                </span>
                <span>
                  {wordCount(note.originalContent)} words · {readTimeLabel(note.originalContent)}
                </span>
              </div>
            </div>

            <div className="px-5 py-6 sm:px-9 sm:py-9">
              {tab === "formatted" ? (
                <FormattedContent content={note.formattedContent} />
              ) : (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F5F3FF] p-4 dark:border-[#1F352E] dark:bg-[#0F1B17] sm:p-5">
                  <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#9CA3AF]">
                    Original Unformatted Draft
                  </p>
                  <pre className="whitespace-pre-wrap font-sans text-[15px] leading-7 text-[#1F2937] dark:text-[#E5E7EB]">
                    {note.originalContent}
                  </pre>
                </div>
              )}
            </div>
          </div>

          <ConfirmDialog
            open={confirmOpen}
            title={
              note.isTrashed
                ? `Permanently delete “${note.title}”?`
                : `Move “${note.title}” to Trash?`
            }
            description={
              note.isTrashed
                ? "This note will be permanently removed and cannot be recovered."
                : "You can restore this note anytime from Trash or delete it permanently later."
            }
            confirmLabel={note.isTrashed ? "Delete forever" : "Move to Trash"}
            busyLabel={note.isTrashed ? "Deleting…" : "Moving…"}
            busy={deleting}
            onCancel={() => setConfirmOpen(false)}
            onConfirm={() => void deleteNote()}
          />
        </article>
      )}
    </Workspace>
  );
}

export default function NotePage() {
  return (
    <Suspense fallback={<Loading label="Opening your note…" />}>
      <NoteDetails />
    </Suspense>
  );
}
