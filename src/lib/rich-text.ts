function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineMarkdownToHtml(text: string): string {
  let out = escapeHtml(text);
  out = out.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*(.+?)\*/g, "<em>$1</em>");
  return out;
}

export function markdownToHtml(markdown: string): string {
  const normalized = markdown.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return "";

  const blocks = normalized.split(/\n{2,}/);
  const htmlBlocks: string[] = [];

  for (const block of blocks) {
    const lines = block.split("\n").filter((l) => l.trim().length > 0);
    if (!lines.length) continue;

    if (lines.every((l) => /^[-*•]\s+/.test(l))) {
      const items = lines
        .map((l) => `<li>${inlineMarkdownToHtml(l.replace(/^[-*•]\s+/, ""))}</li>`)
        .join("");
      htmlBlocks.push(`<ul>${items}</ul>`);
      continue;
    }

    if (lines.every((l) => /^\d+[.)]\s+/.test(l))) {
      const items = lines
        .map((l) => `<li>${inlineMarkdownToHtml(l.replace(/^\d+[.)]\s+/, ""))}</li>`)
        .join("");
      htmlBlocks.push(`<ol>${items}</ol>`);
      continue;
    }

    for (const line of lines) {
      const heading = line.match(/^(#{1,3})\s+(.+)$/);
      if (heading) {
        const tag = `h${heading[1].length}`;
        htmlBlocks.push(`<${tag}>${inlineMarkdownToHtml(heading[2])}</${tag}>`);
      } else if (/^[-*•]\s+/.test(line)) {
        htmlBlocks.push(
          `<ul><li>${inlineMarkdownToHtml(line.replace(/^[-*•]\s+/, ""))}</li></ul>`
        );
      } else if (/^\d+[.)]\s+/.test(line)) {
        htmlBlocks.push(
          `<ol><li>${inlineMarkdownToHtml(line.replace(/^\d+[.)]\s+/, ""))}</li></ol>`
        );
      } else {
        htmlBlocks.push(`<p>${inlineMarkdownToHtml(line)}</p>`);
      }
    }
  }

  return htmlBlocks.join("");
}

function serializeInline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? "").replace(/\u00a0/g, " ");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === "br") return "\n";

  const inner = Array.from(el.childNodes).map(serializeInline).join("");
  if (!inner) return "";

  if ((tag === "strong" || tag === "b") && inner.trim()) {
    return `**${inner}**`;
  }
  if ((tag === "em" || tag === "i") && inner.trim()) {
    return `*${inner}*`;
  }
  return inner;
}

export function htmlToMarkdown(root: HTMLElement): string {
  const blocks: string[] = [];

  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = (child.textContent ?? "").replace(/\u00a0/g, " ").trim();
      if (text) blocks.push(text);
      continue;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue;

    const el = child as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === "h1") {
      const text = serializeInline(el).trim();
      if (text) blocks.push(`# ${text}`);
    } else if (tag === "h2") {
      const text = serializeInline(el).trim();
      if (text) blocks.push(`## ${text}`);
    } else if (tag === "h3") {
      const text = serializeInline(el).trim();
      if (text) blocks.push(`### ${text}`);
    } else if (tag === "ul") {
      const items = Array.from(el.children)
        .filter((li) => li.tagName.toLowerCase() === "li")
        .map((li) => serializeInline(li).trim())
        .filter(Boolean)
        .map((text) => `- ${text}`);
      if (items.length) blocks.push(items.join("\n"));
    } else if (tag === "ol") {
      const items = Array.from(el.children)
        .filter((li) => li.tagName.toLowerCase() === "li")
        .map((li) => serializeInline(li).trim())
        .filter(Boolean)
        .map((text, idx) => `${idx + 1}. ${text}`);
      if (items.length) blocks.push(items.join("\n"));
    } else {
      const raw = serializeInline(el)
        .split("\n")
        .map((l) => l.trimEnd())
        .join("\n")
        .trim();
      if (raw) blocks.push(raw);
    }
  }

  return blocks.join("\n\n").trim();
}
