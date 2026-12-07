import { FormattingService } from './formatting.service';

describe('FormattingService', () => {
  const service = new FormattingService();

  it('creates a title, section and bullets from unstructured meeting notes', () => {
    expect(
      service.format(
        'my project meeting\n\nwe discussed about new features\nneed to complete api integration\ndeadline is friday',
      ),
    ).toBe(
      '# My Project Meeting\n\n## Discussion\n- We discussed about new features.\n- Need to complete API integration.\n\n## Deadline\nFriday.',
    );
  });

  it('normalizes explicit sections, list markers and excessive blank lines', () => {
    expect(
      service.format('  sprint   planning  \n\n\nAgenda:\n* review API\n* confirm tasks'),
    ).toContain('## Agenda\n- Review API.\n- Confirm tasks.');
  });

  it('preserves ordinary prose and punctuation', () => {
    expect(service.format('Remember to email Sam.')).toBe('Remember to email Sam.');
  });

  it('keeps recognized acronyms capitalized in generated titles', () => {
    expect(service.format('api integration notes')).toBe('# API Integration Notes');
  });

  it('preserves numbered lists, explicit heading levels, and separates paragraphs', () => {
    expect(
      service.format(
        '## implementation steps\n1) design ui tokens\n4) connect api   endpoints\n\n### details\nFirst paragraph needs cleanup .\n\nSecond paragraph stays separate',
      ),
    ).toBe(
      '## Implementation Steps\n1. Design UI tokens.\n2. Connect API endpoints.\n\n### Details\nFirst paragraph needs cleanup.\n\nSecond paragraph stays separate.',
    );
  });
});
