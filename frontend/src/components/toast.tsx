"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type ToastVariant = "success" | "info" | "error";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
  toast: {
    success: (message: string) => void;
    info: (message: string) => void;
    error: (message: string) => void;
  };
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TOAST_DURATION_MS = 3200;
const MAX_TOASTS = 4;

const VARIANT_STYLES: Record<
  ToastVariant,
  { badge: string; border: string; icon: typeof CheckCircle2 }
> = {
  success: {
    badge: "bg-[#10B981]/12 text-[#10B981]",
    border: "border-[#10B981]/30",
    icon: CheckCircle2,
  },
  info: {
    badge: "bg-[#C9B9FF]/35 text-[#073B2E] dark:bg-[#4C1D95]/45 dark:text-[#C4B5FD]",
    border: "border-[#C9B9FF] dark:border-[#6D28D9]/45",
    icon: Info,
  },
  error: {
    badge: "bg-[#EF4444]/12 text-[#EF4444]",
    border: "border-[#EF4444]/30",
    icon: AlertCircle,
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "success") => {
      const id = nextId.current++;
      setToasts((prev) => {
        const next = [...prev, { id, message, variant }];
        if (next.length > MAX_TOASTS) {
          const removed = next.shift();
          if (removed) {
            const oldTimer = timers.current.get(removed.id);
            if (oldTimer) {
              clearTimeout(oldTimer);
              timers.current.delete(removed.id);
            }
          }
        }
        return next;
      });

      const timer = setTimeout(() => {
        timers.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, TOAST_DURATION_MS);
      timers.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast,
      toast: {
        success: (message: string) => showToast(message, "success"),
        info: (message: string) => showToast(message, "info"),
        error: (message: string) => showToast(message, "error"),
      },
    }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed top-4 left-4 right-4 z-[100] flex flex-col items-end gap-2.5 sm:top-5 sm:left-auto sm:right-5 sm:w-full sm:max-w-[360px]"
      >
        {toasts.map((item) => {
          const style = VARIANT_STYLES[item.variant];
          const Icon = style.icon;
          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto scale-in flex w-full items-center gap-3 rounded-2xl border bg-white px-4 py-3 text-sm text-[#1F2937] shadow-[0_14px_34px_-10px_rgba(7,59,46,0.2)] dark:bg-[#12201C] dark:text-[#F3F4F6] dark:shadow-[0_14px_34px_-10px_rgba(0,0,0,0.6)] ${style.border}`}
            >
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${style.badge}`}
              >
                <Icon size={16} />
              </span>
              <p className="min-w-0 flex-1 text-[13.5px] font-medium leading-snug text-[#1F2937] dark:text-[#F3F4F6]">
                {item.message}
              </p>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Dismiss notification"
                className="cursor-pointer rounded-lg p-1 text-[#9CA3AF] transition hover:bg-[#F5F3FF] hover:text-[#1F2937] dark:text-[#6B7280] dark:hover:bg-[#1A2E28] dark:hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
