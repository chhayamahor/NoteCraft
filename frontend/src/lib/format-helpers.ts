export const DEFAULT_CATEGORIES = [
  "General",
  "Work",
  "Learning",
  "Meetings",
  "Ideas",
  "Personal",
  "Tasks",
] as const;

export function extractSections(formattedContent: string): string[] {
  const matches = formattedContent.match(/^##\s+(.+)$/gm) ?? [];
  const seen = new Set<string>();
  const sections: string[] = [];
  for (const raw of matches) {
    const label = raw.replace(/^##\s+/, "").trim();
    if (label && !seen.has(label)) {
      seen.add(label);
      sections.push(label);
    }
  }
  return sections;
}

export function cleanSnippet(formattedContent: string): string {
  return formattedContent
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[-*]\s+/gm, "• ")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`(.*?)`/g, "$1")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

export function wordCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function readTimeLabel(text: string): string {
  const words = wordCount(text);
  if (words === 0) return "0 min read";
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatRelativeTime(iso: string, nowMs?: number | null): string {
  if (nowMs == null) return formatShortDate(iso);
  const then = new Date(iso).getTime();
  const diffSec = Math.max(0, Math.floor((nowMs - then) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatShortDate(iso);
}

export function getGreeting(nowMs?: number | null): { greeting: string; dayLabel: string } {
  if (nowMs == null) {
    return { greeting: "Welcome back", dayLabel: "Your workspace" };
  }
  const now = new Date(nowMs);
  const hour = now.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const dayLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(now);
  return { greeting, dayLabel };
}

export type CategoryIconKey =
  | "work"
  | "learning"
  | "personal"
  | "ideas"
  | "meetings"
  | "tasks"
  | "general";

export interface CategoryTheme {
  badge: string;
  headerGradient: string;
  icon: CategoryIconKey;
}

export function getCategoryTheme(category: string): CategoryTheme {
  const key = category.toLowerCase();
  if (key === "work") {
    return {
      badge:
        "bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0] dark:bg-[#065F46]/35 dark:text-[#6EE7B7] dark:border-[#10B981]/30",
      headerGradient:
        "from-[#D1FAE5]/75 via-[#ECFDF5]/45 to-white dark:from-[#0D3B2E]/85 dark:via-[#112B24]/55 dark:to-[#12201C]",
      icon: "work",
    };
  }
  if (key === "learning") {
    return {
      badge:
        "bg-[#EDE9FE] text-[#5B21B6] border-[#DDD6FE] dark:bg-[#4C1D95]/40 dark:text-[#C4B5FD] dark:border-[#8B5CF6]/30",
      headerGradient:
        "from-[#EDE9FE]/85 via-[#F5F3FF]/50 to-white dark:from-[#2E1E4A]/80 dark:via-[#1D1B32]/50 dark:to-[#12201C]",
      icon: "learning",
    };
  }
  if (key === "personal") {
    return {
      badge:
        "bg-[#FFEDD5] text-[#9A3412] border-[#FED7AA] dark:bg-[#7C2D12]/40 dark:text-[#FDBA74] dark:border-[#F97316]/30",
      headerGradient:
        "from-[#FFEDD5]/80 via-[#FFF7ED]/45 to-white dark:from-[#432318]/80 dark:via-[#281C19]/50 dark:to-[#12201C]",
      icon: "personal",
    };
  }
  if (key === "ideas") {
    return {
      badge:
        "bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE] dark:bg-[#312E81]/45 dark:text-[#A5B4FC] dark:border-[#6366F1]/30",
      headerGradient:
        "from-[#E0E7FF]/80 via-[#EEF2FF]/45 to-white dark:from-[#1E2547]/80 dark:via-[#182136]/50 dark:to-[#12201C]",
      icon: "ideas",
    };
  }
  if (key === "meetings") {
    return {
      badge:
        "bg-[#F3E8FF] text-[#6B21A8] border-[#E9D5FF] dark:bg-[#581C87]/40 dark:text-[#D8B4FE] dark:border-[#A855F7]/30",
      headerGradient:
        "from-[#F3E8FF]/80 via-[#FAF5FF]/45 to-white dark:from-[#361D4A]/80 dark:via-[#221A2E]/50 dark:to-[#12201C]",
      icon: "meetings",
    };
  }
  if (key === "tasks") {
    return {
      badge:
        "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0] dark:bg-[#14532D]/45 dark:text-[#86EFAC] dark:border-[#22C55E]/30",
      headerGradient:
        "from-[#DCFCE7]/75 via-[#F0FDF4]/45 to-white dark:from-[#123824]/80 dark:via-[#12271E]/50 dark:to-[#12201C]",
      icon: "tasks",
    };
  }
  return {
    badge:
      "bg-[#F1F5F9] text-[#334155] border-[#E2E8F0] dark:bg-[#1F352E] dark:text-[#CBD5E1] dark:border-[#2D4A40]",
    headerGradient:
      "from-[#F1F5F9]/80 via-[#F8FAFC]/50 to-white dark:from-[#1A2C26]/85 dark:via-[#15241F]/55 dark:to-[#12201C]",
    icon: "general",
  };
}

export function getCategoryStyle(category: string): string {
  return getCategoryTheme(category).badge;
}
