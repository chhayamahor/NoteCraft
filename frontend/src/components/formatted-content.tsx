import { ReactNode } from "react";

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-[#1F2937] dark:text-[#F9FAFB]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key++} className="italic text-[#374151] dark:text-[#D1D5DB]">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="rounded-md border border-[#E2E8F0] bg-[#F5F3FF] px-1.5 py-0.5 font-mono text-[0.86em] text-[#145A43] dark:border-[#274239] dark:bg-[#0F1C18] dark:text-[#6EE7B7]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts.length ? parts : [text];
}

function renderHeading(level: number, text: string, key?: number) {
  if (level === 1) {
    return (
      <h2
        key={key}
        className="border-b border-[#E2E8F0] pb-2.5 text-[24px] font-bold tracking-[-0.02em] text-[#1F2937] dark:border-[#1F352E] dark:text-[#F9FAFB]"
      >
        {renderInline(text)}
      </h2>
    );
  }
  if (level === 2) {
    return (
      <div key={key} className="flex items-center gap-2.5 pt-1">
        <span className="h-4 w-1 rounded-full bg-[#C9B9FF] dark:bg-[#8B5CF6]" aria-hidden="true" />
        <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#145A43] dark:text-[#6EE7B7]">
          {renderInline(text)}
        </h3>
      </div>
    );
  }
  return (
    <h4
      key={key}
      className="pt-0.5 text-[15px] font-semibold tracking-[-0.01em] text-[#1F2937] dark:text-[#F3F4F6]"
    >
      {renderInline(text)}
    </h4>
  );
}

function renderListBlock(lines: string[], key?: number) {
  const isNumbered = lines.every((line) => /^\d+[.)]\s+/.test(line));
  if (isNumbered) {
    return (
      <ol
        key={key}
        className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F5F3FF]/70 px-4 py-3.5 dark:border-[#1F352E] dark:bg-[#0F1B17]"
      >
        {lines.map((line, index) => (
          <li key={index} className="flex items-start gap-3">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-[#C9B9FF]/45 text-[11px] font-semibold text-[#073B2E] dark:bg-[#4C1D95]/50 dark:text-[#C4B5FD]">
              {index + 1}
            </span>
            <span className="text-[#1F2937] dark:text-[#E5E7EB]">
              {renderInline(line.replace(/^\d+[.)]\s+/, ""))}
            </span>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <ul
      key={key}
      className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F5F3FF]/70 px-4 py-3.5 dark:border-[#1F352E] dark:bg-[#0F1B17]"
    >
      {lines.map((line, index) => (
        <li key={index} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#145A43] dark:bg-[#10B981]"
          />
          <span className="text-[#1F2937] dark:text-[#E5E7EB]">
            {renderInline(line.replace(/^[-*•]\s+/, ""))}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function FormattedContent({
  content,
  compact = false,
}: {
  content: string;
  compact?: boolean;
}) {
  const blocks = content.split(/\n{2,}/).filter((b) => b.trim().length > 0);

  if (!blocks.length) {
    return (
      <p className="text-sm italic text-[#9CA3AF]">
        Formatted content will appear here.
      </p>
    );
  }

  return (
    <div
      className={
        compact
          ? "space-y-4 text-[14.5px] leading-7 text-[#1F2937] dark:text-[#E5E7EB]"
          : "space-y-5 text-[15.5px] leading-7 text-[#1F2937] dark:text-[#E5E7EB]"
      }
    >
      {blocks.map((block, index) => {
        const lines = block.split("\n").filter((l) => l.trim().length > 0);
        if (!lines.length) return null;

        const allBullets = lines.every((line) => /^[-*•]\s+/.test(line));
        const allNumbered = lines.every((line) => /^\d+[.)]\s+/.test(line));
        if (allBullets || allNumbered) {
          return renderListBlock(lines, index);
        }

        const firstHeading = lines[0]?.match(/^(#{1,6})\s+(.+)$/);
        if (firstHeading && lines.length > 1) {
          const level = firstHeading[1].length;
          const headingText = firstHeading[2];
          const bodyLines = lines.slice(1);
          const bodyAllBullets = bodyLines.every((l) => /^[-*•]\s+/.test(l));
          const bodyAllNumbered = bodyLines.every((l) => /^\d+[.)]\s+/.test(l));

          return (
            <div key={index} className="space-y-2.5">
              {renderHeading(level, headingText)}
              {bodyAllBullets || bodyAllNumbered ? (
                renderListBlock(bodyLines)
              ) : (
                <div className="space-y-2 pl-3">
                  {bodyLines.map((line, lineIndex) => {
                    if (/^[-*•]\s+/.test(line)) {
                      return (
                        <div key={lineIndex} className="flex items-start gap-3">
                          <span
                            aria-hidden="true"
                            className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#145A43]"
                          />
                          <span>{renderInline(line.replace(/^[-*•]\s+/, ""))}</span>
                        </div>
                      );
                    }
                    const numMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
                    if (numMatch) {
                      return (
                        <div key={lineIndex} className="flex items-start gap-2.5">
                          <span className="mt-0.5 font-semibold text-[#145A43]">
                            {numMatch[1]}.
                          </span>
                          <span>{renderInline(numMatch[2])}</span>
                        </div>
                      );
                    }
                    return <p key={lineIndex}>{renderInline(line)}</p>;
                  })}
                </div>
              )}
            </div>
          );
        }

        return (
          <div key={index} className="space-y-2">
            {lines.map((line, lineIndex) => {
              const heading = line.match(/^(#{1,6})\s+(.+)$/);
              if (heading) {
                return renderHeading(heading[1].length, heading[2], lineIndex);
              }
              if (/^[-*•]\s+/.test(line)) {
                return (
                  <div key={lineIndex} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#145A43]"
                    />
                    <span>{renderInline(line.replace(/^[-*•]\s+/, ""))}</span>
                  </div>
                );
              }
              const numMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
              if (numMatch) {
                return (
                  <div key={lineIndex} className="flex items-start gap-2.5">
                    <span className="font-semibold text-[#145A43]">
                      {numMatch[1]}.
                    </span>
                    <span>{renderInline(numMatch[2])}</span>
                  </div>
                );
              }
              return <p key={lineIndex}>{renderInline(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}
