"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  ChevronDown,
  ChevronRight,
  Files,
  Home,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Star,
  Sun,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import {
  ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CommandPalette } from "@/components/command-palette";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { NoteCraftLogo } from "@/components/logo";
import { useTheme } from "@/components/theme-provider";
import { useToast } from "@/components/toast";
import { api, clearSession, Note, User } from "@/lib/api";
import { formatRelativeTime } from "@/lib/format-helpers";
import { SESSION_LOADING, useStoredUserValue } from "@/lib/session";
import { useScrollLock } from "@/lib/use-scroll-lock";

export function notifyNotesChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("notecraft-notes-changed"));
  }
}

function HeaderBreadcrumb({ pathname }: { pathname: string }) {
  const searchParams = useSearchParams();
  const currentView = searchParams.get("view") ?? "all";
  const currentCategory = searchParams.get("category") ?? "";

  const currentLabel =
    pathname === "/dashboard"
      ? currentCategory
        ? currentCategory
        : currentView === "favorites"
          ? "Favorites"
          : currentView === "archived"
            ? "Archived"
            : currentView === "trash"
              ? "Trash"
              : "All Notes"
      : pathname.includes("/edit")
        ? "Edit Note"
        : pathname === "/notes/new"
          ? "New Note"
          : pathname.includes("/notes/")
            ? "Note View"
            : "Workspace";

  return (
    <div className="flex items-center gap-2 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
      <Link
        href="/dashboard"
        aria-label="Workspace home"
        className="grid h-7 w-7 place-items-center rounded-lg text-[#145A43] transition hover:bg-[#EDF5F1] dark:text-[#34D399] dark:hover:bg-[#1A2E28]"
      >
        <Home size={16} />
      </Link>
      <ChevronRight size={14} className="text-[#9CA3AF] dark:text-[#6B7280]" />
      <Link href="/dashboard" className="transition hover:text-[#111827] dark:hover:text-white">
        Workspace
      </Link>
      <span className="text-[#9CA3AF] dark:text-[#6B7280]">/</span>
      <span className="font-semibold text-[#111827] dark:text-[#F3F4F6]">{currentLabel}</span>
    </div>
  );
}

function SidebarNav({
  notes,
  pathname,
  isDrawer,
  nowMs,
  onCloseDrawer,
}: {
  notes: Note[];
  pathname: string;
  isDrawer: boolean;
  nowMs: number | null;
  onCloseDrawer: () => void;
}) {
  const searchParams = useSearchParams();
  const currentView = searchParams.get("view") ?? "all";
  const currentCategory = searchParams.get("category") ?? "";

  const activeNotes = useMemo(
    () => notes.filter((n) => !n.isArchived && !n.isTrashed),
    [notes]
  );
  const favoriteCount = useMemo(
    () => notes.filter((n) => n.isFavorite && !n.isArchived && !n.isTrashed).length,
    [notes]
  );
  const archivedCount = useMemo(
    () => notes.filter((n) => n.isArchived && !n.isTrashed).length,
    [notes]
  );
  const trashedCount = useMemo(
    () => notes.filter((n) => n.isTrashed).length,
    [notes]
  );

  const latestNote = useMemo(() => {
    const nonTrashed = notes.filter((n) => !n.isTrashed);
    if (!nonTrashed.length) return null;
    return [...nonTrashed].sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )[0];
  }, [notes]);

  const isDashboard = pathname === "/dashboard";
  const isAllActive = isDashboard && currentView === "all" && !currentCategory;
  const isFavActive = isDashboard && currentView === "favorites";
  const isArchActive = isDashboard && currentView === "archived";
  const isTrashActive = isDashboard && currentView === "trash";

  return (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3.5 pb-4 pt-5">
      <div className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">
        Workspace
      </div>

      <Link
        href="/dashboard"
        onClick={() => isDrawer && onCloseDrawer()}
        className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition ${
          isAllActive
            ? "bg-white/15 font-semibold text-white ring-1 ring-white/15 shadow-xs"
            : "font-medium text-white/80 hover:bg-white/[0.08] hover:text-white"
        }`}
      >
        {isAllActive && (
          <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#6EE7B7]" />
        )}
        <Files size={16} className={isAllActive ? "text-[#A7F3D0]" : "text-white/75"} />
        <span>All Notes</span>
        <span
          className={`ml-auto grid min-w-[24px] place-items-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
            isAllActive
              ? "bg-white/20 text-white"
              : "bg-white/12 text-white/80"
          }`}
        >
          {activeNotes.length}
        </span>
      </Link>

      <Link
        href="/dashboard?view=favorites"
        onClick={() => isDrawer && onCloseDrawer()}
        className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition ${
          isFavActive
            ? "bg-white/15 font-semibold text-white ring-1 ring-white/15 shadow-xs"
            : "font-medium text-white/80 hover:bg-white/[0.08] hover:text-white"
        }`}
      >
        {isFavActive && (
          <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#6EE7B7]" />
        )}
        <Star
          size={16}
          className={isFavActive ? "fill-[#FDE68A] text-[#FDE68A]" : "text-white/75"}
        />
        <span>Favorites</span>
        <span
          className={`ml-auto grid min-w-[24px] place-items-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
            isFavActive
              ? "bg-white/20 text-white"
              : "bg-white/12 text-white/80"
          }`}
        >
          {favoriteCount}
        </span>
      </Link>

      <Link
        href="/dashboard?view=archived"
        onClick={() => isDrawer && onCloseDrawer()}
        className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition ${
          isArchActive
            ? "bg-white/15 font-semibold text-white ring-1 ring-white/15 shadow-xs"
            : "font-medium text-white/80 hover:bg-white/[0.08] hover:text-white"
        }`}
      >
        {isArchActive && (
          <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#6EE7B7]" />
        )}
        <Archive size={16} className={isArchActive ? "text-[#A7F3D0]" : "text-white/75"} />
        <span>Archived</span>
        <span
          className={`ml-auto grid min-w-[24px] place-items-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
            isArchActive
              ? "bg-white/20 text-white"
              : "bg-white/12 text-white/80"
          }`}
        >
          {archivedCount}
        </span>
      </Link>

      <Link
        href="/dashboard?view=trash"
        onClick={() => isDrawer && onCloseDrawer()}
        className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition ${
          isTrashActive
            ? "bg-white/15 font-semibold text-white ring-1 ring-white/15 shadow-xs"
            : "font-medium text-white/80 hover:bg-white/[0.08] hover:text-white"
        }`}
      >
        {isTrashActive && (
          <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#6EE7B7]" />
        )}
        <Trash2 size={16} className={isTrashActive ? "text-[#A7F3D0]" : "text-white/75"} />
        <span>Trash</span>
        {trashedCount > 0 && (
          <span
            className={`ml-auto grid min-w-[24px] place-items-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
              isTrashActive
                ? "bg-white/20 text-white"
                : "bg-white/12 text-white/80"
            }`}
          >
            {trashedCount}
          </span>
        )}
      </Link>

      <div className="pt-6">
        <div className="flex items-center gap-2 px-2.5 pb-2.5 text-[12px] font-medium text-white/85">
          <Zap size={13} className="fill-white/85 text-white/85" />
          <span>Recent Activity</span>
        </div>
        {latestNote ? (
          <Link
            href={`/notes/${latestNote.id}`}
            title={latestNote.title}
            onClick={() => isDrawer && onCloseDrawer()}
            className="flex items-start gap-3 rounded-xl px-2.5 py-1.5 transition hover:bg-white/[0.07]"
          >
            <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#34D399] ring-4 ring-[#10B981]/30" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium text-white/95">
                Note saved
              </div>
              <div className="text-[11.5px] text-white/60">
                {formatRelativeTime(latestNote.updatedAt, nowMs)}
              </div>
            </div>
          </Link>
        ) : (
          <div className="flex items-center gap-3 px-2.5 py-1.5 text-[12px] text-white/55">
            <span className="h-2 w-2 shrink-0 rounded-full bg-white/30" />
            <span>No recent activity</span>
          </div>
        )}
      </div>
    </nav>
  );
}

export function Workspace({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const stored = useStoredUserValue();
  const [notes, setNotes] = useState<Note[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();

  useScrollLock(drawerOpen);

  let user: User | null = null;
  if (stored && stored !== SESSION_LOADING) {
    try {
      user = JSON.parse(stored) as User;
    } catch {
      /* Invalid session data is cleared by the effect. */
    }
  }

  const refreshNotes = useCallback(() => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("notecraft_token") : null;
    if (!token) return;
    api
      .get<Note[]>("/notes")
      .then(({ data }) => {
        setNotes(data);
        setNowMs(Date.now());
      })
      .catch(() => {
        /* Page-level views surface API errors directly. */
      });
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("notecraft_token");
    if (stored === SESSION_LOADING) return;
    if (!token || !stored) {
      router.replace("/login");
      return;
    }
    try {
      JSON.parse(stored) as User;
    } catch {
      clearSession();
      router.replace("/login");
      return;
    }
    refreshNotes();
  }, [router, stored, refreshNotes]);

  useEffect(() => {
    window.addEventListener("notecraft-notes-changed", refreshNotes);
    return () => window.removeEventListener("notecraft-notes-changed", refreshNotes);
  }, [refreshNotes]);

  useEffect(() => {
    if (!userMenuOpen) return;
    function handleOutside(event: MouseEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    }
    window.addEventListener("mousedown", handleOutside);
    return () => window.removeEventListener("mousedown", handleOutside);
  }, [userMenuOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (userMenuOpen) {
          setUserMenuOpen(false);
          return;
        }
        if (drawerOpen) {
          setDrawerOpen(false);
          return;
        }
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setDrawerOpen(false);
        setUserMenuOpen(false);
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (paletteOpen || drawerOpen || confirmSignOutOpen) return;
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (
        !isTyping &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        event.key.toLowerCase() === "n"
      ) {
        event.preventDefault();
        router.push("/notes/new");
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [paletteOpen, drawerOpen, confirmSignOutOpen, userMenuOpen, router]);

  function requestSignOut() {
    setDrawerOpen(false);
    setUserMenuOpen(false);
    setConfirmSignOutOpen(true);
  }

  function confirmSignOut() {
    setConfirmSignOutOpen(false);
    setDrawerOpen(false);
    setUserMenuOpen(false);
    clearSession();
    toast.success("Signed out successfully");
    router.replace("/login");
  }

  function handleToggleTheme() {
    const next = toggleTheme();
    toast.info(next === "dark" ? "Dark theme enabled" : "Light theme enabled");
  }

  if (!user) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F6F7FB] text-sm text-[#6B7280] dark:bg-[#0B1412] dark:text-[#9CA3AF]">
        <div className="flex items-center gap-2.5">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#145A43] dark:border-[#1F352E] dark:border-t-[#10B981]" />
          <span>Opening your workspace…</span>
        </div>
      </div>
    );
  }

  const sidebarContent = (isDrawer: boolean) => (
    <div className="relative flex h-full flex-col overflow-hidden border-r border-[#0B4634] bg-gradient-to-b from-[#063A2B] via-[#063729] to-[#04291E] text-white">
      {/* Subtle layered emerald wave at bottom matching reference */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 220"
        className="pointer-events-none absolute bottom-0 left-0 w-full opacity-35"
      >
        <path
          d="M0 115 C 65 55, 165 145, 260 75 L 260 220 L 0 220 Z"
          fill="#0C543E"
        />
        <path
          d="M0 155 C 90 105, 180 185, 260 125 L 260 220 L 0 220 Z"
          fill="#094533"
        />
      </svg>

      <div className="relative z-10 flex items-center justify-between px-5 pb-4 pt-6">
        <Link
          href="/dashboard"
          onClick={() => isDrawer && setDrawerOpen(false)}
        >
          <NoteCraftLogo size="md" light bare />
        </Link>
        {isDrawer && (
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
            className="grid h-9 w-9 place-items-center rounded-xl border border-white/15 text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <X size={17} />
          </button>
        )}
      </div>

      <div className="relative z-10 px-3.5 pb-1 pt-1">
        <Link
          href="/notes/new"
          onClick={() => isDrawer && setDrawerOpen(false)}
          className="flex items-center gap-2.5 rounded-xl bg-[#EDF5F1] px-3.5 py-2.5 text-sm font-semibold text-[#063729] shadow-xs transition hover:bg-white"
        >
          <Plus size={16} strokeWidth={2.3} />
          <span>New Note</span>
          <kbd className="ml-auto hidden rounded-md bg-[#CFE4D8] px-1.5 py-0.5 text-[10px] font-bold text-[#063729] lg:inline-block">
            N
          </kbd>
        </Link>
      </div>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <Suspense fallback={<div className="flex-1" />}>
          <SidebarNav
            notes={notes}
            pathname={pathname}
            isDrawer={isDrawer}
            nowMs={nowMs}
            onCloseDrawer={() => setDrawerOpen(false)}
          />
        </Suspense>
      </div>

      <div className="relative z-10 p-3.5">
        <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.04] px-3 py-2.5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-[#063729]">
            {user.name[0]?.toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-white">
              {user.name}
            </div>
            <div className="truncate text-[11px] text-white/65">{user.email}</div>
          </div>
          <button
            type="button"
            onClick={requestSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="cursor-pointer rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-[#EF4444]"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F7FB] transition-colors duration-200 dark:bg-[#0B1412] lg:flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[248px]">
        {sidebarContent(false)}
      </aside>

      {/* Mobile & Tablet Slide-over Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex overscroll-contain lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <div
            className="fixed inset-0 bg-[#063729]/45 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="slide-in-left relative z-10 h-full w-[276px] max-w-[85vw] shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      <main className="relative min-h-screen min-w-0 flex-1 lg:ml-[248px]">
        {/* Mobile & Tablet Sticky Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#E5E7EB]/80 bg-white/90 px-4 backdrop-blur-md dark:border-[#1F352E] dark:bg-[#0F1B17]/90 sm:px-6 lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#E2E8F0] bg-white text-[#111827] transition hover:bg-[#F5F3FF] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#F3F4F6] dark:hover:bg-[#1A2E28]"
            >
              <Menu size={18} />
            </button>
            <Link href="/dashboard" className="truncate">
              <NoteCraftLogo size="sm" />
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search notes"
              className="grid h-9 w-9 place-items-center rounded-full border border-[#E2E8F0] bg-white text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#111827] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#9CA3AF] dark:hover:bg-[#1A2E28] dark:hover:text-white"
            >
              <Search size={16} />
            </button>
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="grid h-9 w-9 place-items-center rounded-full border border-[#E2E8F0] bg-white text-[#4B5563] transition hover:bg-[#F5F3FF] hover:text-[#111827] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#FDE68A] dark:hover:bg-[#1A2E28]"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <Link
              href="/notes/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#063729] px-3.5 text-xs font-semibold text-white transition hover:bg-[#0D4935] dark:bg-[#10B981] dark:text-[#063729] dark:hover:bg-[#34D399]"
            >
              <Plus size={14} />
              <span>New</span>
            </Link>
          </div>
        </header>

        {/* Desktop Sticky Top Bar */}
        <header className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-[#E5E7EB]/80 bg-white/85 px-8 backdrop-blur-md dark:border-[#1F352E] dark:bg-[#0F1B17]/90 lg:flex">
          <Suspense fallback={<div className="h-5 w-40" />}>
            <HeaderBreadcrumb pathname={pathname} />
          </Suspense>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex min-w-[230px] items-center gap-2.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 text-xs text-[#6B7280] transition hover:border-[#145A43]/40 hover:bg-white hover:text-[#111827] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#9CA3AF] dark:hover:border-[#10B981]/50 dark:hover:bg-[#162823] dark:hover:text-white"
            >
              <Search size={13} className="text-[#9CA3AF]" />
              <span>Search notes…</span>
              <kbd className="ml-auto rounded-md border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#6B7280] dark:border-[#274239] dark:bg-[#0B1412] dark:text-[#9CA3AF]">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="grid h-9 w-9 place-items-center rounded-full border border-[#E2E8F0] bg-white text-[#4B5563] transition hover:border-[#145A43]/40 hover:bg-[#F5F3FF] hover:text-[#111827] dark:border-[#1F352E] dark:bg-[#12201C] dark:text-[#FDE68A] dark:hover:border-[#10B981]/50 dark:hover:bg-[#1A2E28]"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2 transition hover:bg-[#F3F4F6] dark:hover:bg-[#1A2E28]"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#063729] text-xs font-bold text-white dark:bg-[#10B981] dark:text-[#063729]">
                  {user.name[0]?.toUpperCase()}
                </span>
                <ChevronDown size={14} className="text-[#6B7280] dark:text-[#9CA3AF]" />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="scale-in absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-1.5 shadow-[0_14px_34px_-10px_rgba(7,59,46,0.2)] dark:border-[#1F352E] dark:bg-[#12201C] dark:shadow-[0_14px_34px_-10px_rgba(0,0,0,0.55)]"
                >
                  <div className="border-b border-[#F1F5F9] px-3 py-2.5 dark:border-[#1F352E]">
                    <p className="truncate text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={requestSignOut}
                    className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#EF4444] transition hover:bg-[#EF4444]/10"
                  >
                    <LogOut size={14} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1220px] px-4 pb-14 pt-6 sm:px-6 lg:px-8 lg:pt-7">
          {children}
        </div>
      </main>

      {paletteOpen && (
        <CommandPalette
          open={paletteOpen}
          notes={notes}
          onClose={() => setPaletteOpen(false)}
        />
      )}

      <ConfirmDialog
        open={confirmSignOutOpen}
        title="Sign out of NoteCraft?"
        description="You will be signed out of your workspace and returned to the login screen."
        confirmLabel="Sign out"
        busyLabel="Signing out…"
        icon={<LogOut size={20} />}
        onCancel={() => setConfirmSignOutOpen(false)}
        onConfirm={confirmSignOut}
      />
    </div>
  );
}
