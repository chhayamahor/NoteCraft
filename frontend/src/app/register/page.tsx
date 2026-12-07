"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderOpen,
  Lock,
  Mail,
  UserRound,
} from "lucide-react";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast";
import { api, getErrorMessage, saveSession, User } from "@/lib/api";

const SERIF_FONT = {
  fontFamily: 'Georgia, Cambria, "Times New Roman", Times, serif',
};

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { toast } = useToast();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (trimmedName.length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const { data } = await api.post<{ accessToken: string; user: User }>(
        "/auth/register",
        { name: trimmedName, email: trimmedEmail, password }
      );
      saveSession(data.accessToken, data.user);
      toast.success("Account created successfully");
      router.replace("/dashboard");
    } catch (reason) {
      setError(getErrorMessage(reason));
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-[#F5F3FF] lg:grid lg:grid-cols-2">
      {/* Mobile / Tablet Forest Header */}
      <div className="bg-[#073B2E] px-6 py-8 text-white lg:hidden">
        <div className="mx-auto flex max-w-[430px] flex-col gap-3">
          <Link href="/" className="inline-flex w-fit items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/15">
              <BookOpen size={18} strokeWidth={1.9} />
            </span>
            <span
              style={SERIF_FONT}
              className="text-[20px] font-semibold tracking-[-0.01em] text-white"
            >
              NoteCraft
            </span>
          </Link>
          <h1
            style={SERIF_FONT}
            className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em]"
          >
            Organize Ideas,
            <br />
            Write With <span className="text-[#C9B9FF]">Clarity.</span>
          </h1>
          <p className="text-[13px] leading-5 text-white/75">
            Create your private NoteCraft workspace and keep every note structured.
          </p>
        </div>
      </div>

      {/* Desktop Left Brand Panel */}
      <section className="hidden bg-[#073B2E] px-12 py-11 text-white lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-12">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-3 transition-opacity hover:opacity-90"
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/15">
            <BookOpen size={20} strokeWidth={1.9} />
          </span>
          <span
            style={SERIF_FONT}
            className="text-[22px] font-semibold tracking-[-0.01em] text-white"
          >
            NoteCraft
          </span>
        </Link>

        <div className="my-auto max-w-[460px] py-8">
          <h1
            style={SERIF_FONT}
            className="text-[44px] font-bold leading-[1.12] tracking-[-0.02em] text-white xl:text-[52px]"
          >
            Organize Ideas,
            <br />
            Write With <span className="text-[#C9B9FF]">Clarity.</span>
          </h1>

          <p className="mt-5 max-w-[380px] text-[15.5px] leading-[1.6] text-white/75">
            Capture notes in rich text or plain drafts. NoteCraft cleans spacing, detects headings, and structures lists on save.
          </p>

          <div className="mt-6 h-[3px] w-11 rounded-full bg-[#C9B9FF]" />

          <ul className="mt-8 space-y-4">
            <li className="flex items-center gap-3.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-white/10 bg-white/[0.08] text-[#C9B9FF]">
                <CheckCircle2 size={16} strokeWidth={1.9} />
              </span>
              <span className="text-[14.5px] font-medium text-white/90">
                Auto-formatted headings &amp; lists
              </span>
            </li>
            <li className="flex items-center gap-3.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-white/10 bg-white/[0.08] text-[#C9B9FF]">
                <FolderOpen size={16} strokeWidth={1.9} />
              </span>
              <span className="text-[14.5px] font-medium text-white/90">
                Categories, tags &amp; favorites
              </span>
            </li>
            <li className="flex items-center gap-3.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-white/10 bg-white/[0.08] text-[#C9B9FF]">
                <BookOpen size={16} strokeWidth={1.9} />
              </span>
              <span className="text-[14.5px] font-medium text-white/90">
                Original draft preserved safely
              </span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-white/50">
          Simple, fast, and private to your account
        </p>
      </section>

      {/* Right Soft Lavender Form Column */}
      <section className="flex flex-1 flex-col items-center justify-center bg-[#F5F3FF] px-4 py-10 sm:px-8 sm:py-12">
        <div className="w-full max-w-[430px]">
          <div className="nf-card-elevated fade-in rounded-[24px] px-7 py-8 sm:px-9 sm:py-10">
            <div className="text-center">
              <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-[#145A43] text-white shadow-sm">
                <BookOpen size={22} strokeWidth={1.9} />
              </div>
              <h2
                style={SERIF_FONT}
                className="text-[28px] font-bold leading-tight tracking-[-0.02em] text-[#1F2937] sm:text-[30px]"
              >
                Create Account
              </h2>
              <p className="mt-1.5 text-[13.5px] text-[#6B7280]">
                Set up your personal NoteCraft workspace
              </p>
            </div>

            <form onSubmit={submit} noValidate className="mt-7 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-[#1F2937]">
                  Full name
                </span>
                <span className="relative flex items-center">
                  <UserRound
                    size={16}
                    className="pointer-events-none absolute left-4 text-[#6B7280]"
                  />
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="h-[46px] w-full rounded-full border border-[#E2E8F0] bg-[#F5F3FF] pl-11 pr-4 text-[14px] text-[#1F2937] outline-none transition placeholder:text-[#9CA3AF] focus:border-[#145A43] focus:bg-white focus:ring-4 focus:ring-[#C9B9FF]/45"
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-[#1F2937]">
                  Email address
                </span>
                <span className="relative flex items-center">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-4 text-[#6B7280]"
                  />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-[46px] w-full rounded-full border border-[#E2E8F0] bg-[#F5F3FF] pl-11 pr-4 text-[14px] text-[#1F2937] outline-none transition placeholder:text-[#9CA3AF] focus:border-[#145A43] focus:bg-white focus:ring-4 focus:ring-[#C9B9FF]/45"
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-[#1F2937]">
                  Password
                </span>
                <span className="relative flex items-center">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-4 text-[#6B7280]"
                  />
                  <input
                    type={visible ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="h-[46px] w-full rounded-full border border-[#E2E8F0] bg-[#F5F3FF] pl-11 pr-11 text-[14px] text-[#1F2937] outline-none transition placeholder:text-[#9CA3AF] focus:border-[#145A43] focus:bg-white focus:ring-4 focus:ring-[#C9B9FF]/45"
                  />
                  <button
                    type="button"
                    onClick={() => setVisible(!visible)}
                    aria-label={visible ? "Hide password" : "Show password"}
                    className="absolute right-3 rounded-full p-1.5 text-[#6B7280] transition hover:bg-[#E2E8F0]/60 hover:text-[#1F2937]"
                  >
                    {visible ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                </span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-2.5 text-sm text-[#EF4444]"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="nf-primary-shadow mt-2 flex h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#145A43] text-[14.5px] font-semibold text-white transition hover:bg-[#0D4935] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Creating account…
                  </>
                ) : (
                  <>
                    Create account <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-[13px] text-[#6B7280]">
            <Lock size={13} className="text-[#9CA3AF]" />
            <span>Already have an account?</span>
            <Link
              href="/login"
              className="font-semibold text-[#145A43] transition hover:text-[#0D4935] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
