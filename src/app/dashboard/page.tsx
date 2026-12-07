"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock3,
  FilePlus2,
  FileText,
  Folder,
  GraduationCap,
  Heart,
  LayoutGrid,
  Lightbulb,
  List,
  PencilLine,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DashboardSkeleton } from "@/components/loading";
import { useToast } from "@/components/toast";
import { notifyNotesChanged, Workspace } from "@/components/workspace";
import { api, getErrorMessage, Note } from "@/lib/api";
import {
  CategoryIconKey,
  cleanSnippet,
  formatRelativeTime,
  formatShortDate,
  getCategoryTheme,
  getGreeting,
  readTimeLabel,
} from "@/lib/format-helpers";
import { useStoredUserValue } from "@/lib/session";

type SortMode = "updated" | "created" | "title";
type ViewMode = "grid" | "list";
type ScopeView = "all" | "favorites" | "archived" | "trash";

function CategoryBadgeIcon({ icon }: { icon: CategoryIconKey }) {
  switch (icon) {
    case "work":
      return <Briefcase size={12} />;
    case "learning":
      return <GraduationCap size={12} />;
    case "personal":
      return <User size={12} />;
    case "ideas":
      return <Lightbulb size={12} />;
    case "meetings":
      return <Users size={12} />;
    case "tasks":
      return <CheckSquare size={12} />;
    default:
      return <Folder size={12} />;
  }
}

function DashboardContents() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlView = (searchParams.get("view") as ScopeView | null) ?? "all";
  const urlCategory = searchParams.get("category") ?? "All";

  const [notes, setNotes] = useState<Note[]>([]);
  const [query, setQuery] = useState("");
  const activeCategory = urlCategory;
  const [sortBy, setSortBy] = useState<SortMode>("updated");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmEmptyTrash, setConfirmEmptyTrash] = useState(false);
  const [emptyingTrash, setEmptyingTrash] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const userValue = useStoredUserValue();
  let firstName = "there";
  try {
    firstName =
      (JSON.parse(userValue ?? "{}") as { name?: string }).name?.split(" ")[0] ??
      "there";
  } catch {
    /* Invalid session data is handled by Workspace. */
  }

  const { greeting, dayLabel } = getGreeting(nowMs);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setNowMs(Date.now()));
    api
      .get<Note[]>("/notes")
      .then(({ data }) => setNotes(data))
      .catch((reason: unknown) => setError(getErrorMessage(reason)))
      .finally(() => setLoading(false));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (!isTyping && e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeNotes = useMemo(
    () => notes.filter((n) => !n.isArchived && !n.isTrashed),
    [notes]
  );
  const favoriteNotes = useMemo(
    () => notes.filter((n) => n.isFavorite && !n.isArchived && !n.isTrashed),
    [notes]
  );
  const archivedNotes = useMemo(
    () => notes.filter((n) => n.isArchived && !n.isTrashed),
    [notes]
  );
  const trashedNotes = useMemo(() => notes.filter((n) => n.isTrashed), [notes]);

  const todayCount = useMemo(() => {
    if (nowMs == null) return 0;
    const todayStart = new Date(nowMs);
    todayStart.setHours(0, 0, 0, 0);
    return activeNotes.filter(
      (n) =>
        new Date(n.createdAt).getTime() >= todayStart.getTime() ||
        new Date(n.updatedAt).getTime() >= todayStart.getTime()
    ).length;
  }, [activeNotes, nowMs]);

  const weeklyCount = useMemo(() => {
    if (nowMs == null) return 0;
    const weekAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
    return activeNotes.filter(
      (n) => new Date(n.createdAt).getTime() >= weekAgo
    ).length;
  }, [activeNotes, nowMs]);

  const weeklyFavoriteCount = useMemo(() => {
    if (nowMs == null) return 0;
    const weekAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
    return favoriteNotes.filter(
      (n) => new Date(n.updatedAt).getTime() >= weekAgo
    ).length;
  }, [favoriteNotes, nowMs]);

  const availableCategories = useMemo(() => {
    const source =
      urlView === "trash"
        ? trashedNotes
        : urlView === "archived"
          ? archivedNotes
          : urlView === "favorites"
            ? favoriteNotes
            : activeNotes;
    const counts = new Map<string, number>();
    for (const note of source) {
      const cat = note.category || "General";
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return [
      "All",
      ...Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([cat]) => cat),
    ];
  }, [activeNotes, favoriteNotes, archivedNotes, trashedNotes, urlView]);

  const filtered = useMemo(() => {
    const term = query.toLowerCase().trim();
    const base =
      urlView === "trash"
        ? trashedNotes
        : urlView === "archived"
          ? archivedNotes
          : urlView === "favorites"
            ? favoriteNotes
            : activeNotes;

    const matched = base.filter((note) => {
      if (activeCategory !== "All" && (note.category || "General") !== activeCategory) {
        return false;
      }
      if (!term) return true;
      return `${note.title} ${note.category} ${(note.tags ?? []).join(" ")} ${note.originalContent} ${note.formattedContent}`
        .toLowerCase()
        .includes(term);
    });

    return [...matched].sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "created") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [
    activeNotes,
    favoriteNotes,
    archivedNotes,
    trashedNotes,
    urlView,
    query,
    activeCategory,
    sortBy,
  ]);

  async function toggleFavorite(note: Note) {
    const nextValue = !note.isFavorite;
    setNotes((current) =>
      current.map((n) => (n.id === note.id ? { ...n, isFavorite: nextValue } : n))
    );
    try {
      const { data } = await api.put<Note>(`/notes/${note.id}`, {
        isFavorite: nextValue,
      });
      setNotes((current) => current.map((n) => (n.id === note.id ? data : n)));
      notifyNotesChanged();
      if (nextValue) {
        toast.success("Added to favorites");
      } else {
        toast.info("Removed from favorites");
      }
    } catch (reason) {
      setNotes((current) =>
        current.map((n) =>
          n.id === note.id ? { ...n, isFavorite: note.isFavorite } : n
        )
      );
      const msg = getErrorMessage(reason);
      setError(msg);
      toast.error(msg);
    }
  }

  async function toggleArchive(note: Note) {
    const nextValue = !note.isArchived;
    setNotes((current) =>
      current.map((n) => (n.id === note.id ? { ...n, isArchived: nextValue } : n))
    );
    try {
      const { data } = await api.put<Note>(`/notes/${note.id}`, {
        isArchived: nextValue,
      });
      setNotes((current) => current.map((n) => (n.id === note.id ? data : n)));
      notifyNotesChanged();
      toast.success(
        nextValue ? "Note archived" : "Note restored from archive"
      );
    } catch (reason) {
      setNotes((current) =>
        current.map((n) =>
          n.id === note.id ? { ...n, isArchived: note.isArchived } : n
        )
      );
      const msg = getErrorMessage(reason);
      setError(msg);
      toast.error(msg);
    }
  }

  async function restoreFromTrash(note: Note) {
    try {
      const { data } = await api.put<Note>(`/notes/${note.id}`, {
        isTrashed: false,
      });
      setNotes((current) => current.map((n) => (n.id === note.id ? data : n)));
      notifyNotesChanged();
      toast.success("Note restored from Trash");
    } catch (reason) {
      const msg = getErrorMessage(reason);
      setError(msg);
      toast.error(msg);
    }
  }

  async function confirmDelete() {
    if (!noteToDelete) return;
    setDeleting(true);
    const permanent = noteToDelete.isTrashed;
    try {
      if (permanent) {
        await api.delete(`/notes/${noteToDelete.id}?permanent=true`);
        setNotes((current) => current.filter((item) => item.id !== noteToDelete.id));
        toast.success("Note permanently deleted");
      } else {
        const { data } = await api.delete<{ note?: Note }>(`/notes/${noteToDelete.id}`);
        setNotes((current) =>
          current.map((item) =>
            item.id === noteToDelete.id
              ? data.note ?? { ...item, isTrashed: true, trashedAt: new Date().toISOString() }
              : item
          )
        );
        toast.success("Note moved to Trash");
      }
      notifyNotesChanged();
      setNoteToDelete(null);
    } catch (reason) {
      const msg = getErrorMessage(reason);
      setError(msg);
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  }

  async function emptyTrash() {
    setEmptyingTrash(true);
    try {
      await api.delete("/notes/trash/empty");
      setNotes((current) => current.filter((item) => !item.isTrashed));
      notifyNotesChanged();
      toast.success("Trash emptied");
      setConfirmEmptyTrash(false);
    } catch (reason) {
      const msg = getErrorMessage(reason);
      setError(msg);
      toast.error(msg);
    } finally {
      setEmptyingTrash(false);
    }
  }

  function setScope(view: ScopeView) {
    if (view === "all") {
      router.push("/dashboard");
    } else {
      router.push(`/dashboard?view=${view}`);
    }
  }

  function setActiveCategory(cat: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (cat === "All") {
      params.delete("category");
    } else {
      params.set("category", cat);
    }
    const qs = params.toString();
    router.push(qs ? `/dashboard?${qs}` : "/dashboard");
  }

  const scopeHeading =
    urlView === "favorites"
      ? "Favorite Notes"
      : urlView === "archived"
        ? "Archived Notes"
        : urlView === "trash"
          ? "Trash"
          : activeCategory !== "All"
            ? `${activeCategory} Notes`
            : "Recent Notes";

  return (
    <div className="fade-in space-y-6">
      {/* Hero Greeting Banner */}
      <section className="nf-hero-bg relative overflow-hidden rounded-[22px] border border-[#E5E7EB]/90 px-6 py-6 shadow-[0_6px_26px_-12px_rgba(7,59,46,0.12)] dark:border-[#1F352E] dark:shadow-[0_10px_28px_-12px_rgba(0,0,0,0.5)] sm:px-8 sm:py-7">
        {/* Soft decorative flowing background shapes */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 220"
          className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-55 dark:opacity-30"
        >
          <path
            d="M120 0 C 260 60, 320 180, 600 120 L 600 0 Z"
            fill="rgba(201, 185, 255, 0.25)"
          />
          <path
            d="M240 220 C 360 130, 470 150, 600 60 L 600 220 Z"
            fill="rgba(167, 243, 208, 0.22)"
          />
        </svg>

        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D1FAE5]/80 px-3 py-1 text-xs font-semibold text-[#065F46] dark:bg-[#065F46]/45 dark:text-[#6EE7B7]">
              <Calendar size={13} />
              {dayLabel}
            </span>
            <h1 className="font-editorial mt-3 text-[28px] font-bold leading-tight tracking-[-0.02em] text-[#111827] dark:text-[#F9FAFB] sm:text-[36px]">
              {greeting}, {firstName}! <span aria-hidden="true">👋</span>
            </h1>
            <p className="mt-1.5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              Organize your thoughts, capture ideas and stay productive.
            </p>
          </div>

          <Link
            href="/notes/new"
            className="nf-primary-shadow inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-[#063729] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0D4935] dark:bg-[#10B981] dark:text-[#063729] dark:hover:bg-[#34D399] sm:w-auto"
          >
            <Plus size={16} strokeWidth={2.4} />
            <span>Create Note</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#EF4444]"
        >
          {error}
        </p>
      )}

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* Overview Stat Cards */}
          <section
            aria-label="Workspace overview"
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <button
              type="button"
              onClick={() => setScope("all")}
              className={`group flex items-center gap-4 rounded-2xl border bg-white p-4 text-left shadow-[0_4px_20px_-8px_rgba(7,59,46,0.08)] transition hover:-translate-y-0.5 hover:border-[#145A43]/40 dark:bg-[#12201C] dark:shadow-[0_8px_22px_-10px_rgba(0,0,0,0.45)] dark:hover:border-[#10B981]/50 sm:p-5 ${
                urlView === "all" && activeCategory === "All"
                  ? "border-[#145A43]/30 ring-2 ring-[#C9B9FF]/60 dark:border-[#10B981]/45 dark:ring-[#10B981]/25"
                  : "border-[#E5E7EB]/90 dark:border-[#1F352E]"
              }`}
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#D1FAE5]/80 text-[#065F46] transition group-hover:bg-[#063729] group-hover:text-white dark:bg-[#065F46]/35 dark:text-[#6EE7B7] dark:group-hover:bg-[#10B981] dark:group-hover:text-[#063729]">
                <FileText size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between">
                  <span className="text-2xl font-bold tracking-[-0.02em] text-[#111827] dark:text-[#F9FAFB]">
                    {activeNotes.length}
                  </span>
                  <ArrowRight
                    size={15}
                    className="text-[#9CA3AF] transition group-hover:translate-x-0.5 group-hover:text-[#063729] dark:text-[#6B7280] dark:group-hover:text-[#6EE7B7]"
                  />
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    Total Notes
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#10B981]">
                    <ArrowUp size={11} /> +{weeklyCount} this week
                  </span>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setScope("all");
                setSortBy("updated");
              }}
              className="group flex items-center gap-4 rounded-2xl border border-[#E5E7EB]/90 bg-white p-4 text-left shadow-[0_4px_20px_-8px_rgba(7,59,46,0.08)] transition hover:-translate-y-0.5 hover:border-[#7C3AED]/40 dark:border-[#1F352E] dark:bg-[#12201C] dark:shadow-[0_8px_22px_-10px_rgba(0,0,0,0.45)] dark:hover:border-[#8B5CF6]/50 sm:p-5"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#EDE9FE] text-[#7C3AED] transition group-hover:bg-[#7C3AED] group-hover:text-white dark:bg-[#4C1D95]/40 dark:text-[#C4B5FD]">
                <Calendar size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between">
                  <span className="text-2xl font-bold tracking-[-0.02em] text-[#111827] dark:text-[#F9FAFB]">
                    {todayCount}
                  </span>
                  <ArrowRight
                    size={15}
                    className="text-[#9CA3AF] transition group-hover:translate-x-0.5 group-hover:text-[#7C3AED] dark:text-[#6B7280] dark:group-hover:text-[#C4B5FD]"
                  />
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">Today</span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#10B981]">
                    <ArrowUp size={11} /> +{todayCount} today
                  </span>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setScope("favorites")}
              className={`group flex items-center gap-4 rounded-2xl border bg-white p-4 text-left shadow-[0_4px_20px_-8px_rgba(7,59,46,0.08)] transition hover:-translate-y-0.5 hover:border-[#F59E0B]/50 dark:bg-[#12201C] dark:shadow-[0_8px_22px_-10px_rgba(0,0,0,0.45)] sm:p-5 ${
                urlView === "favorites"
                  ? "border-[#F59E0B]/40 ring-2 ring-[#FDE68A] dark:ring-[#F59E0B]/30"
                  : "border-[#E5E7EB]/90 dark:border-[#1F352E]"
              }`}
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#FEF3C7] text-[#F59E0B] transition group-hover:bg-[#F59E0B] group-hover:text-white dark:bg-[#78350F]/40 dark:text-[#FBBF24]">
                <Star size={20} className="fill-current" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between">
                  <span className="text-2xl font-bold tracking-[-0.02em] text-[#111827] dark:text-[#F9FAFB]">
                    {favoriteNotes.length}
                  </span>
                  <ArrowRight
                    size={15}
                    className="text-[#9CA3AF] transition group-hover:translate-x-0.5 group-hover:text-[#D97706] dark:text-[#6B7280] dark:group-hover:text-[#FBBF24]"
                  />
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    Favorites
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#10B981]">
                    <ArrowUp size={11} /> +{weeklyFavoriteCount} this week
                  </span>
                </div>
              </div>
            </button>
          </section>

          {/* Search & Scope Filter Toolbar */}
          <section className="space-y-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Pill Search Bar */}
              <div className="flex min-h-[44px] flex-1 items-center gap-3 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 shadow-2xs transition focus-within:border-[#145A43] focus-within:ring-4 focus-within:ring-[#C9B9FF]/40 dark:border-[#1F352E] dark:bg-[#12201C] dark:focus-within:border-[#10B981] dark:focus-within:ring-[#10B981]/20">
                <Search size={16} className="shrink-0 text-[#9CA3AF] dark:text-[#6B7280]" />
                <input
                  ref={searchInputRef}
                  aria-label="Search notes"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search your notes, tags or content..."
                  className="min-w-0 flex-1 bg-transparent text-sm text-[#111827] outline-none placeholder:text-[#9CA3AF] dark:text-[#F3F4F6] dark:placeholder:text-[#6B7280]"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="rounded-full p-1 text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:bg-[#1A2E28] dark:hover:text-white"
                  >
                    <X size={15} />
                  </button>
                ) : (
                  <kbd className="hidden rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-semibold text-[#6B7280] dark:border-[#274239] dark:bg-[#0B1412] dark:text-[#9CA3AF] sm:inline-block">
                    /
                  </kbd>
                )}
              </div>

              {/* Scope Pills + Sort + View Mode */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "favorites", label: "Favorites" },
                      { id: "archived", label: "Archived" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setScope(tab.id)}
                      className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                        urlView === tab.id
                          ? "bg-[#063729] text-white shadow-xs dark:bg-[#10B981] dark:text-[#063729]"
                          : "border border-[#E5E7EB] bg-white text-[#4B5563] hover:border-[#145A43]/40 hover:text-[#111827] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#9CA3AF] dark:hover:border-[#10B981]/50 dark:hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Sort notes"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortMode)}
                  className="min-h-[38px] rounded-full border border-[#E5E7EB] bg-white px-4 py-1.5 text-xs font-semibold text-[#111827] outline-none transition hover:border-[#145A43]/40 focus:border-[#145A43] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#F3F4F6] dark:hover:border-[#10B981]/50"
                >
                  <option value="updated">Recently updated</option>
                  <option value="created">Newest created</option>
                  <option value="title">Title (A–Z)</option>
                </select>

                <div className="flex items-center rounded-full border border-[#E5E7EB] bg-white p-1 dark:border-[#1F352E] dark:bg-[#12201C]">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    aria-label="Grid view"
                    aria-pressed={viewMode === "grid"}
                    className={`grid h-7 w-8 place-items-center rounded-full transition ${
                      viewMode === "grid"
                        ? "bg-[#063729] text-white dark:bg-[#10B981] dark:text-[#063729]"
                        : "text-[#6B7280] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-white"
                    }`}
                  >
                    <LayoutGrid size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    aria-label="List view"
                    aria-pressed={viewMode === "list"}
                    className={`grid h-7 w-8 place-items-center rounded-full transition ${
                      viewMode === "list"
                        ? "bg-[#063729] text-white dark:bg-[#10B981] dark:text-[#063729]"
                        : "text-[#6B7280] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-white"
                    }`}
                  >
                    <List size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Category Filter Pills */}
            {availableCategories.length > 1 && (
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                {availableCategories.map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-[#063729] text-white dark:bg-[#10B981] dark:text-[#063729]"
                          : "border border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#145A43]/40 hover:text-[#111827] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#9CA3AF] dark:hover:border-[#10B981]/50 dark:hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Notes Section Header */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2.5">
              <span className="h-5 w-1 rounded-full bg-[#063729] dark:bg-[#10B981]" />
              <h2 className="font-editorial text-xl font-bold tracking-[-0.015em] text-[#111827] dark:text-[#F9FAFB]">
                {scopeHeading}
              </h2>
              <span className="rounded-full bg-[#EDE9FE] px-2.5 py-0.5 text-xs font-semibold text-[#5B21B6] dark:bg-[#4C1D95]/45 dark:text-[#C4B5FD]">
                {filtered.length}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {urlView === "trash" && trashedNotes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmEmptyTrash(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#EF4444] transition hover:bg-[#EF4444]/10 dark:bg-[#12201C]"
                >
                  <Trash2 size={13} />
                  <span>Empty Trash</span>
                </button>
              )}
              {(urlView !== "all" || activeCategory !== "All" || query) && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    router.push("/dashboard");
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#145A43] transition hover:text-[#063729] dark:text-[#34D399] dark:hover:text-[#6EE7B7]"
                >
                  <span>View all</span>
                  <ArrowRight size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Notes Grid / List / Empty State */}
          {filtered.length ? (
            viewMode === "grid" ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filtered.map((note) => {
                  const snippet = cleanSnippet(note.formattedContent);
                  const category = note.category || "General";
                  const theme = getCategoryTheme(category);
                  const tags = note.tags ?? [];
                  return (
                    <article
                      key={note.id}
                      className="group relative flex min-h-[228px] flex-col overflow-hidden rounded-2xl border border-[#E5E7EB]/90 bg-white shadow-[0_4px_18px_-6px_rgba(7,59,46,0.08)] transition duration-200 hover:-translate-y-0.5 hover:border-[#145A43]/35 hover:shadow-[0_14px_28px_-10px_rgba(7,59,46,0.14)] dark:border-[#1F352E] dark:bg-[#12201C] dark:shadow-[0_8px_22px_-10px_rgba(0,0,0,0.5)] dark:hover:border-[#10B981]/45"
                    >
                      {/* Soft Category Gradient Header */}
                      <div
                        className={`relative flex items-center justify-between bg-gradient-to-br ${theme.headerGradient} px-4 pb-5 pt-4`}
                      >
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${theme.badge}`}
                        >
                          <CategoryBadgeIcon icon={theme.icon} />
                          <span>{category}</span>
                        </span>

                        {!note.isTrashed && (
                          <button
                            type="button"
                            onClick={() => void toggleFavorite(note)}
                            aria-label={
                              note.isFavorite ? "Remove from favorites" : "Add to favorites"
                            }
                            title={
                              note.isFavorite ? "Remove from favorites" : "Favorite note"
                            }
                            className={`grid h-8 w-8 place-items-center rounded-full bg-white shadow-xs transition hover:scale-105 dark:bg-[#1A2E28] ${
                              note.isFavorite
                                ? "text-[#7C3AED] dark:text-[#C4B5FD]"
                                : "text-[#6B7280] hover:text-[#7C3AED] dark:text-[#9CA3AF] dark:hover:text-[#C4B5FD]"
                            }`}
                          >
                            <Heart
                              size={15}
                              className={
                                note.isFavorite
                                  ? "fill-[#7C3AED] dark:fill-[#C4B5FD]"
                                  : ""
                              }
                            />
                          </button>
                        )}
                      </div>

                      {/* Note Title & Body */}
                      <Link
                        href={`/notes/${note.id}`}
                        className="-mt-1 flex flex-1 flex-col px-4 pb-3"
                      >
                        <h3 className="line-clamp-1 text-[16px] font-bold tracking-[-0.015em] text-[#111827] transition group-hover:text-[#145A43] dark:text-[#F3F4F6] dark:group-hover:text-[#6EE7B7]">
                          {note.title}
                        </h3>

                        <p className="mt-1.5 line-clamp-2 whitespace-pre-line text-[13px] leading-[1.55] text-[#6B7280] dark:text-[#9CA3AF]">
                          {snippet || "Empty note"}
                        </p>

                        {tags.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {tags.slice(0, 2).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-md bg-[#F5F3FF] px-2 py-0.5 text-[10.5px] font-medium text-[#6B7280] dark:bg-[#1A2E28] dark:text-[#9CA3AF]"
                              >
                                #{tag}
                              </span>
                            ))}
                            {tags.length > 2 && (
                              <span className="rounded-md bg-[#F5F3FF] px-2 py-0.5 text-[10.5px] font-medium text-[#6B7280] dark:bg-[#1A2E28] dark:text-[#9CA3AF]">
                                +{tags.length - 2}
                              </span>
                            )}
                          </div>
                        )}
                      </Link>

                      {/* Card Footer */}
                      <div className="mt-auto flex items-center justify-between border-t border-[#F1F5F9] px-4 py-2.5 text-[11.5px] font-medium text-[#6B7280] dark:border-[#1F352E] dark:text-[#9CA3AF]">
                        <span
                          title={formatShortDate(note.updatedAt)}
                          className="flex min-w-0 items-center gap-1 truncate"
                        >
                          <Clock3 size={12} className="shrink-0 text-[#9CA3AF] dark:text-[#6B7280]" />
                          <span className="truncate">
                            {formatRelativeTime(note.updatedAt, nowMs)} ·{" "}
                            {readTimeLabel(note.originalContent)}
                          </span>
                        </span>

                        <div className="flex shrink-0 items-center gap-0.5">
                          {note.isTrashed ? (
                            <button
                              type="button"
                              onClick={() => void restoreFromTrash(note)}
                              aria-label={`Restore ${note.title}`}
                              title="Restore note"
                              className="grid h-7 w-7 place-items-center rounded-lg text-[#145A43] transition hover:bg-[#D1FAE5]/70 dark:text-[#6EE7B7] dark:hover:bg-[#065F46]/40"
                            >
                              <RotateCcw size={14} />
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => void toggleArchive(note)}
                                aria-label={note.isArchived ? "Unarchive note" : "Archive note"}
                                title={note.isArchived ? "Restore from archive" : "Archive note"}
                                className="grid h-7 w-7 place-items-center rounded-lg text-[#9CA3AF] transition hover:bg-[#F3F4F6] hover:text-[#145A43] dark:text-[#6B7280] dark:hover:bg-[#1A2E28] dark:hover:text-[#6EE7B7]"
                              >
                                {note.isArchived ? (
                                  <ArchiveRestore size={14} />
                                ) : (
                                  <Archive size={14} />
                                )}
                              </button>

                              <Link
                                href={`/notes/${note.id}/edit`}
                                aria-label={`Edit ${note.title}`}
                                title="Edit note"
                                className="grid h-7 w-7 place-items-center rounded-lg text-[#9CA3AF] transition hover:bg-[#F3F4F6] hover:text-[#145A43] dark:text-[#6B7280] dark:hover:bg-[#1A2E28] dark:hover:text-[#6EE7B7]"
                              >
                                <PencilLine size={14} />
                              </Link>
                            </>
                          )}

                          <button
                            type="button"
                            aria-label={
                              note.isTrashed
                                ? `Permanently delete ${note.title}`
                                : `Move ${note.title} to Trash`
                            }
                            title={note.isTrashed ? "Delete permanently" : "Move to Trash"}
                            onClick={() => setNoteToDelete(note)}
                            className="grid h-7 w-7 place-items-center rounded-lg text-[#9CA3AF] transition hover:bg-[#EF4444]/10 hover:text-[#EF4444] dark:text-[#6B7280] dark:hover:text-[#F87171]"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="divide-y divide-[#F1F5F9] overflow-hidden rounded-2xl border border-[#E5E7EB]/90 bg-white shadow-[0_4px_18px_-6px_rgba(7,59,46,0.08)] dark:divide-[#1F352E] dark:border-[#1F352E] dark:bg-[#12201C]">
                {filtered.map((note) => {
                  const snippet = cleanSnippet(note.formattedContent);
                  const category = note.category || "General";
                  const theme = getCategoryTheme(category);
                  return (
                    <div
                      key={note.id}
                      className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-[#F8FAFC] dark:hover:bg-[#172924] sm:gap-4 sm:px-5 sm:py-4"
                    >
                      <button
                        type="button"
                        onClick={() => void toggleFavorite(note)}
                        aria-label={
                          note.isFavorite ? "Remove from favorites" : "Add to favorites"
                        }
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#E5E7EB] bg-white transition hover:border-[#7C3AED]/40 dark:border-[#274239] dark:bg-[#1A2E28] ${
                          note.isFavorite
                            ? "text-[#7C3AED] dark:text-[#C4B5FD]"
                            : "text-[#9CA3AF] hover:text-[#7C3AED] dark:text-[#6B7280] dark:hover:text-[#C4B5FD]"
                        }`}
                      >
                        <Heart
                          size={14}
                          className={
                            note.isFavorite
                              ? "fill-[#7C3AED] dark:fill-[#C4B5FD]"
                              : ""
                          }
                        />
                      </button>

                      <Link href={`/notes/${note.id}`} className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-[15px] font-bold text-[#111827] group-hover:text-[#145A43] dark:text-[#F3F4F6] dark:group-hover:text-[#6EE7B7]">
                            {note.title}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${theme.badge}`}
                          >
                            <CategoryBadgeIcon icon={theme.icon} />
                            {category}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                          {snippet || "Empty note"}
                        </p>
                      </Link>

                      <div className="hidden shrink-0 text-right text-xs text-[#6B7280] dark:text-[#9CA3AF] sm:block">
                        <div className="font-medium text-[#111827] dark:text-[#F3F4F6]">
                          {formatRelativeTime(note.updatedAt, nowMs)}
                        </div>
                        <div className="inline-flex items-center gap-1 text-[11px] text-[#10B981]">
                          <CheckCircle2 size={10} /> Auto-formatted
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {note.isTrashed ? (
                          <button
                            type="button"
                            onClick={() => void restoreFromTrash(note)}
                            aria-label={`Restore ${note.title}`}
                            title="Restore note"
                            className="grid h-8 w-8 place-items-center rounded-lg text-[#145A43] transition hover:bg-[#D1FAE5]/70 dark:text-[#6EE7B7] dark:hover:bg-[#065F46]/40"
                          >
                            <RotateCcw size={15} />
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => void toggleArchive(note)}
                              aria-label={note.isArchived ? "Unarchive note" : "Archive note"}
                              className="grid h-8 w-8 place-items-center rounded-lg text-[#9CA3AF] transition hover:bg-[#F3F4F6] hover:text-[#145A43] dark:text-[#6B7280] dark:hover:bg-[#1A2E28] dark:hover:text-[#6EE7B7]"
                            >
                              {note.isArchived ? (
                                <ArchiveRestore size={15} />
                              ) : (
                                <Archive size={15} />
                              )}
                            </button>
                            <Link
                              href={`/notes/${note.id}/edit`}
                              aria-label={`Edit ${note.title}`}
                              className="grid h-8 w-8 place-items-center rounded-lg text-[#9CA3AF] transition hover:bg-[#F3F4F6] hover:text-[#145A43] dark:text-[#6B7280] dark:hover:bg-[#1A2E28] dark:hover:text-[#6EE7B7]"
                            >
                              <PencilLine size={15} />
                            </Link>
                          </>
                        )}
                        <button
                          type="button"
                          aria-label={
                            note.isTrashed
                              ? `Permanently delete ${note.title}`
                              : `Move ${note.title} to Trash`
                          }
                          title={note.isTrashed ? "Delete permanently" : "Move to Trash"}
                          onClick={() => setNoteToDelete(note)}
                          className="grid h-8 w-8 place-items-center rounded-lg text-[#9CA3AF] transition hover:bg-[#EF4444]/10 hover:text-[#EF4444] dark:text-[#6B7280] dark:hover:text-[#F87171]"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="flex min-h-[290px] flex-col items-center justify-center rounded-2xl border border-[#E5E7EB]/90 bg-white px-6 py-12 text-center shadow-[0_4px_18px_-6px_rgba(7,59,46,0.06)] dark:border-[#1F352E] dark:bg-[#12201C]">
              <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-[#EDE9FE] text-[#5B21B6] dark:bg-[#4C1D95]/40 dark:text-[#C4B5FD]">
                {urlView === "favorites" ? (
                  <Heart size={22} />
                ) : urlView === "archived" ? (
                  <Archive size={22} />
                ) : urlView === "trash" ? (
                  <Trash2 size={22} />
                ) : (
                  <BookOpen size={22} />
                )}
              </div>
              <h3 className="font-editorial text-xl font-bold tracking-[-0.015em] text-[#111827] dark:text-[#F9FAFB]">
                {urlView === "trash"
                  ? "Trash is empty"
                  : query || activeCategory !== "All"
                    ? "No notes match your filters"
                    : urlView === "favorites"
                      ? "No favorite notes yet"
                      : urlView === "archived"
                        ? "Archive is empty"
                        : "Create your first note"}
              </h3>
              <p className="mt-1.5 max-w-md text-sm leading-6 text-[#6B7280] dark:text-[#9CA3AF]">
                {urlView === "trash"
                  ? "Notes you delete will appear here so you can restore them or delete them forever."
                  : query || activeCategory !== "All"
                    ? "Try clearing your search or category filter to view your other notes."
                    : urlView === "favorites"
                      ? "Tap the heart on important notes so they stay pinned right here for quick access."
                      : urlView === "archived"
                        ? "Notes you archive will appear here safely out of your main view."
                        : "Write rough ideas, meeting notes, or structured outlines. NoteCraft formats them cleanly when you save."}
              </p>
              <div className="mt-6 flex flex-col items-center gap-2.5 sm:flex-row">
                {(query || activeCategory !== "All") && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setActiveCategory("All");
                    }}
                    className="rounded-full border border-[#E5E7EB] bg-white px-5 py-2.5 text-sm font-semibold text-[#111827] transition hover:bg-[#F5F3FF] dark:border-[#1F352E] dark:bg-[#172924] dark:text-[#F3F4F6] dark:hover:bg-[#1F352E]"
                  >
                    Reset filters
                  </button>
                )}
                {urlView !== "all" ? (
                  <button
                    type="button"
                    onClick={() => setScope("all")}
                    className="rounded-full border border-[#E5E7EB] bg-white px-5 py-2.5 text-sm font-semibold text-[#111827] transition hover:bg-[#F5F3FF] dark:border-[#1F352E] dark:bg-[#172924] dark:text-[#F3F4F6] dark:hover:bg-[#1F352E]"
                  >
                    View all notes
                  </button>
                ) : (
                  <Link
                    href="/notes/new"
                    className="nf-primary-shadow inline-flex items-center gap-2 rounded-full bg-[#063729] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0D4935] dark:bg-[#10B981] dark:text-[#063729] dark:hover:bg-[#34D399]"
                  >
                    <FilePlus2 size={16} /> New Note
                  </Link>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(noteToDelete)}
        title={
          noteToDelete?.isTrashed
            ? `Permanently delete “${noteToDelete?.title ?? ""}”?`
            : `Move “${noteToDelete?.title ?? ""}” to Trash?`
        }
        description={
          noteToDelete?.isTrashed
            ? "This note will be permanently removed and cannot be recovered."
            : "You can restore this note anytime from Trash or delete it permanently later."
        }
        confirmLabel={noteToDelete?.isTrashed ? "Delete forever" : "Move to Trash"}
        busyLabel={noteToDelete?.isTrashed ? "Deleting…" : "Moving…"}
        busy={deleting}
        onCancel={() => setNoteToDelete(null)}
        onConfirm={() => void confirmDelete()}
      />

      <ConfirmDialog
        open={confirmEmptyTrash}
        title="Empty Trash?"
        description={`All ${trashedNotes.length} trashed note${trashedNotes.length === 1 ? "" : "s"} will be permanently deleted. This action cannot be undone.`}
        confirmLabel="Empty Trash"
        busyLabel="Emptying…"
        busy={emptyingTrash}
        onCancel={() => setConfirmEmptyTrash(false)}
        onConfirm={() => void emptyTrash()}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Workspace>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContents />
      </Suspense>
    </Workspace>
  );
}
