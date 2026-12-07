"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace(localStorage.getItem("notecraft_token") ? "/dashboard" : "/login");
  }, [router]);
  return (
    <div className="grid min-h-screen place-items-center bg-[#F5F3FF] text-sm text-[#6B7280]">
      <div className="flex items-center gap-2.5">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#145A43]" />
        <span>Opening NoteCraft…</span>
      </div>
    </div>
  );
}
