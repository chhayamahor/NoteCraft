import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ThemeProvider } from "@/components/theme-provider";
import { ToastProvider } from "@/components/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "NoteCraft — Clean Note Workspace",
  description:
    "Write freely and let NoteCraft automatically organize headings, lists, and structure on save.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("notecraft_theme")==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark";}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen bg-[#F6F7FB] text-[#111827] antialiased dark:bg-[#0B1412] dark:text-[#F3F4F6]">
        <ThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
