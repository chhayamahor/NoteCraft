import { Injectable } from '@nestjs/common';

const SECTION_LABELS: Record<string, string> = {
  agenda: 'Agenda',
  discussion: 'Discussion',
  discussed: 'Discussion',
  decisions: 'Decisions',
  decision: 'Decisions',
  'action items': 'Action Items',
  actions: 'Action Items',
  tasks: 'Tasks',
  'next steps': 'Next Steps',
  deadline: 'Deadline',
  deadlines: 'Deadlines',
  'follow-up': 'Follow-up',
  notes: 'Notes',
  ideas: 'Ideas',
  goals: 'Goals',
  summary: 'Summary',
};

const ACRONYMS: Record<string, string> = {
  api: 'API',
  ai: 'AI',
  ui: 'UI',
  ux: 'UX',
  url: 'URL',
  http: 'HTTP',
  sql: 'SQL',
  id: 'ID',
  css: 'CSS',
  html: 'HTML',
  json: 'JSON',
  jwt: 'JWT',
};

const BULLET_RE = /^[-*•]\s+/;
const NUMBERED_RE = /^\d+[.)]\s+/;

@Injectable()
export class FormattingService {
  format(content: string): string {
    const lines = content
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((line) => line.replace(/[ \t]+/g, ' ').trim());
    const blocks: string[][] = [];
    let current: string[] = [];

    for (const line of lines) {
      if (!line) {
        if (current.length) blocks.push(current);
        current = [];
      } else {
        current.push(line);
      }
    }
    if (current.length) blocks.push(current);
    if (!blocks.length) return '';

    const output: string[] = [];
    let start = 0;
    const firstLine = blocks[0][0];
    if (
      blocks[0].length === 1 &&
      firstLine.length <= 90 &&
      !/[.!?]$/.test(firstLine) &&
      !/^[-*•#>\d]/.test(firstLine) &&
      !this.sectionHeading(firstLine)
    ) {
      output.push(`# ${this.titleCase(firstLine)}`);
      output.push('');
      start = 1;
    }

    let hasSection = false;
    for (const block of blocks.slice(start)) {
      let index = 0;
      while (index < block.length) {
        const line = block[index];
        const explicit = this.explicitHeading(line);
        const label = explicit ? null : this.sectionHeading(line);
        const semanticHeading =
          !explicit &&
          !label &&
          /^(?:we\s+)?(?:discussed|talked about)\b/i.test(line)
            ? 'Discussion'
            : null;
        const heading = explicit?.text ?? label ?? semanticHeading;

        if (heading) {
          if (output.length && output[output.length - 1] !== '') output.push('');
          const hashes = explicit ? '#'.repeat(Math.min(explicit.level, 3)) : '##';
          output.push(`${hashes} ${heading}`);

          const rest = explicit ? '' : this.sectionRemainder(line, heading);
          const sectionContent: string[] = [];
          if (rest) sectionContent.push(rest);
          index += 1;

          while (
            index < block.length &&
            !this.explicitHeading(block[index]) &&
            !this.sectionHeading(block[index])
          ) {
            sectionContent.push(block[index]);
            index += 1;
          }

          if (sectionContent.length > 0) {
            const useBullets =
              heading === 'Discussion' ||
              sectionContent.length > 1 ||
              sectionContent.some((item) => BULLET_RE.test(item));
            output.push(...this.formatListOrParagraph(sectionContent, useBullets));
          }
          output.push('');
          hasSection = true;
          continue;
        }

        const bodyContent: string[] = [line];
        index += 1;
        while (
          index < block.length &&
          !this.explicitHeading(block[index]) &&
          !this.sectionHeading(block[index]) &&
          !/^(?:we\s+)?(?:discussed|talked about)\b/i.test(block[index])
        ) {
          bodyContent.push(block[index]);
          index += 1;
        }

        if (!hasSection && start > 0) {
          output.push('## Notes');
          hasSection = true;
        }

        const hasExplicitList = bodyContent.some(
          (item) => BULLET_RE.test(item) || NUMBERED_RE.test(item),
        );
        const looksLikeShortList =
          bodyContent.length > 1 &&
          bodyContent.every((item) => item.length <= 80 && !/[.!?]$/.test(item));

        output.push(
          ...this.formatListOrParagraph(
            bodyContent,
            hasExplicitList || looksLikeShortList,
          ),
        );
        output.push('');
      }
    }

    return output.join('\n').trim();
  }

  private formatListOrParagraph(
    items: string[],
    defaultToBullets: boolean,
  ): string[] {
    const result: string[] = [];
    let numberedIndex = 0;

    for (const raw of items) {
      const formatted = this.formatLine(raw);
      if (!formatted) continue;

      if (NUMBERED_RE.test(raw)) {
        numberedIndex += 1;
        result.push(`${numberedIndex}. ${formatted}`);
      } else if (BULLET_RE.test(raw)) {
        numberedIndex = 0;
        result.push(`- ${formatted.replace(/^[-*]\s*/, '')}`);
      } else if (defaultToBullets) {
        numberedIndex = 0;
        result.push(`- ${formatted.replace(/^[-*]\s*/, '')}`);
      } else {
        numberedIndex = 0;
        result.push(formatted);
      }
    }

    return result;
  }

  private explicitHeading(line: string): { level: number; text: string } | null {
    const match = line.match(/^(#{1,6})\s+(.+)$/);
    if (!match) return null;
    return {
      level: match[1].length,
      text: this.titleCase(match[2]),
    };
  }

  private sectionHeading(line: string): string | null {
    const colonLabel = line.match(/^([A-Za-z][A-Za-z &/-]{1,35}):\s*(.*)$/);
    if (colonLabel) return this.titleCase(colonLabel[1]);
    const normalized = line.toLowerCase().replace(/[.!?]$/, '');
    if (SECTION_LABELS[normalized]) return SECTION_LABELS[normalized];
    if (/^(?:the\s+)?(?:deadline|due date)\s+(?:is\s+)?/i.test(line)) {
      return 'Deadline';
    }
    if (/^(?:action items?|next steps|follow[- ]?up)\b/i.test(line)) {
      return this.titleCase(line.replace(/:$/, ''));
    }
    return null;
  }

  private sectionRemainder(line: string, heading: string): string {
    if (/^(?:the\s+)?(?:deadline|due date)\s+(?:is\s+)?/i.test(line)) {
      return line.replace(/^(?:the\s+)?(?:deadline|due date)\s+(?:is\s+)?/i, '');
    }
    if (/^[^:]+:\s*/.test(line)) return line.replace(/^[^:]+:\s*/, '');
    if (heading === 'Discussion' && /^(?:we\s+)?(?:discussed|talked about)\b/i.test(line)) return line;
    return '';
  }

  private formatLine(source: string): string {
    let line = source
      .replace(BULLET_RE, '')
      .replace(NUMBERED_RE, '')
      .replace(/\s+([,.;!?])/g, '$1')
      .replace(/([,.;!?])(?=\S)/g, '$1 ')
      .replace(/\s{2,}/g, ' ')
      .trim();

    line = this.capitalize(line);
    line = line.replace(
      /\b(api|ai|ui|ux|url|http|sql|id|css|html|json|jwt)\b/gi,
      (word) => ACRONYMS[word.toLowerCase()],
    );
    if (line && !/[.!?:;*`]$/.test(line)) line += '.';
    return line;
  }

  private capitalize(value: string): string {
    const text = value.trim().replace(/\s+/g, ' ');
    return text ? text[0].toLocaleUpperCase() + text.slice(1) : text;
  }

  private titleCase(value: string): string {
    return value
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/\b[a-z][a-z0-9]*\b/gi, (word) =>
        ACRONYMS[word.toLowerCase()] ?? this.capitalize(word),
      );
  }
}
