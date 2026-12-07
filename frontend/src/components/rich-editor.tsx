"use client";

import {
  Bold,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Pilcrow,
} from "lucide-react";
import { ClipboardEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { htmlToMarkdown, markdownToHtml } from "@/lib/rich-text";

interface RichEditorProps {
  value: string;
  syncVersion: number;
  onChange: (markdown: string) => void;
  onShortcutPreview?: () => void;
  placeholder?: string;
}

const SECTION_CHIPS = ["Agenda:", "Discussion:", "Decisions:", "Action items:", "Next steps:"];

export function RichEditor({
  value,
  syncVersion,
  onChange,
  onShortcutPreview,
  placeholder,
}: RichEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [rawMode, setRawMode] = useState(false);

  // Hydrate contentEditable whenever an external reset/example/mode switch happens
  useEffect(() => {
    if (rawMode || !editorRef.current) return;
    const html = markdownToHtml(value);
    if (editorRef.current.innerHTML !== html) {
      editorRef.current.innerHTML = html;
    }
  }, [syncVersion, rawMode]); // eslint-disable-line react-hooks/exhaustive-deps

  function syncFromDom() {
    if (!editorRef.current) return;
    onChange(htmlToMarkdown(editorRef.current));
  }

  function applyCommand(command: string, commandValue?: string) {
    if (rawMode || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, commandValue);
    syncFromDom();
  }

  function insertSectionLabel(label: string) {
    if (rawMode) {
      const prefix =
        value.length > 0 && !value.endsWith("\n")
          ? "\n\n"
          : value.length > 0 && !value.endsWith("\n\n")
            ? "\n"
            : "";
      onChange(`${value}${prefix}${label}\n`);
      return;
    }

    if (!editorRef.current) return;
    editorRef.current.focus();
    const p = document.createElement("p");
    p.textContent = label;
    const emptyP = document.createElement("p");
    emptyP.appendChild(document.createElement("br"));
    editorRef.current.appendChild(p);
    editorRef.current.appendChild(emptyP);

    const range = document.createRange();
    range.setStart(emptyP, 0);
    range.collapse(true);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    syncFromDom();
  }

  function handlePaste(e: ClipboardEvent<HTMLDivElement>) {
    e.preventDefault();
    const plain = e.clipboardData.getData("text/plain");
    if (!plain) return;
    document.execCommand("insertText", false, plain);
    syncFromDom();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement | HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      onShortcutPreview?.();
    }
  }

  function toggleRawMode(nextRaw: boolean) {
    if (nextRaw === rawMode) return;
    if (!nextRaw && editorRef.current) {
      editorRef.current.innerHTML = markdownToHtml(value);
    }
    setRawMode(nextRaw);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F5F3FF]/50 focus-within:border-[#145A43] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#C9B9FF]/40 dark:border-[#1F352E] dark:bg-[#0E1916] dark:focus-within:border-[#10B981] dark:focus-within:bg-[#101D19] dark:focus-within:ring-[#10B981]/20">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-3 py-2 dark:border-[#1F352E] dark:bg-[#12201C]">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            disabled={rawMode}
            onClick={() => applyCommand("formatBlock", "H1")}
            title="Heading 1"
            aria-label="Heading 1"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#145A43] disabled:opacity-40"
          >
            <Heading1 size={15} />
          </button>
          <button
            type="button"
            disabled={rawMode}
            onClick={() => applyCommand("formatBlock", "H2")}
            title="Heading 2"
            aria-label="Heading 2"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#145A43] disabled:opacity-40"
          >
            <Heading2 size={15} />
          </button>
          <button
            type="button"
            disabled={rawMode}
            onClick={() => applyCommand("formatBlock", "H3")}
            title="Heading 3"
            aria-label="Heading 3"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#145A43] disabled:opacity-40"
          >
            <Heading3 size={15} />
          </button>
          <button
            type="button"
            disabled={rawMode}
            onClick={() => applyCommand("formatBlock", "P")}
            title="Paragraph"
            aria-label="Paragraph"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#145A43] disabled:opacity-40"
          >
            <Pilcrow size={14} />
          </button>

          <span className="mx-1 h-4 w-px bg-[#E2E8F0]" aria-hidden="true" />

          <button
            type="button"
            disabled={rawMode}
            onClick={() => applyCommand("insertUnorderedList")}
            title="Bullet List"
            aria-label="Bullet list"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#145A43] disabled:opacity-40"
          >
            <List size={15} />
          </button>
          <button
            type="button"
            disabled={rawMode}
            onClick={() => applyCommand("insertOrderedList")}
            title="Numbered List"
            aria-label="Numbered list"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#145A43] disabled:opacity-40"
          >
            <ListOrdered size={15} />
          </button>

          <span className="mx-1 h-4 w-px bg-[#E2E8F0]" aria-hidden="true" />

          <button
            type="button"
            disabled={rawMode}
            onClick={() => applyCommand("bold")}
            title="Bold (Ctrl+B)"
            aria-label="Bold"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#145A43] disabled:opacity-40"
          >
            <Bold size={14} />
          </button>
          <button
            type="button"
            disabled={rawMode}
            onClick={() => applyCommand("italic")}
            title="Italic (Ctrl+I)"
            aria-label="Italic"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#6B7280] transition hover:bg-[#F5F3FF] hover:text-[#145A43] disabled:opacity-40"
          >
            <Italic size={14} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => toggleRawMode(!rawMode)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
            rawMode
              ? "border-[#145A43] bg-[#C9B9FF]/30 text-[#073B2E]"
              : "border-[#E2E8F0] bg-[#F5F3FF] text-[#6B7280] hover:text-[#1F2937]"
          }`}
        >
          <Code2 size={12} />
          {rawMode ? "Plain / Markdown" : "Rich Text"}
        </button>
      </div>

      {/* Quick Section Chips */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-[#E2E8F0] bg-[#F5F3FF]/70 px-3 py-2 dark:border-[#1F352E] dark:bg-[#0F1B17]">
        <span className="shrink-0 text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
          Quick sections:
        </span>
        {SECTION_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => insertSectionLabel(chip)}
            className="shrink-0 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6B7280] transition hover:border-[#145A43]/40 hover:text-[#145A43] dark:border-[#1F352E] dark:bg-[#162823] dark:text-[#9CA3AF] dark:hover:border-[#10B981]/50 dark:hover:text-[#6EE7B7]"
          >
            + {chip.replace(":", "")}
          </button>
        ))}
      </div>

      {/* Editor Surface */}
      {rawMode ? (
        <textarea
          aria-label="Note content"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={50000}
          rows={13}
          placeholder={placeholder}
          className="min-h-[290px] w-full bg-transparent p-4 text-[15px] leading-7 text-[#1F2937] outline-none placeholder:text-[#9CA3AF] dark:text-[#F3F4F6] dark:placeholder:text-[#6B7280] sm:p-5"
        />
      ) : (
        <div
          ref={editorRef}
          role="textbox"
          aria-multiline="true"
          aria-label="Note content"
          contentEditable
          suppressContentEditableWarning
          onInput={syncFromDom}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          data-placeholder={
            placeholder ??
            "Start writing your note… Use headings, lists, or rough meeting notes and NoteCraft will auto-format everything when you save."
          }
          className="nf-editor-content min-h-[290px] w-full p-4 text-[15px] leading-7 text-[#1F2937] outline-none dark:text-[#F3F4F6] sm:p-5"
        />
      )}
    </div>
  );
}
