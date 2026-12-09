import { describe, expect, it } from 'vitest';

import { numbered, rowIdAt, rowPathById } from './sectionChat';

const doc = {
  contentSections: [
    {
      id: 'g1',
      contentSection: [
        { id: 'a', blockType: 'contentSection' },
        { id: 'b', blockType: 'contentSection' },
      ],
    },
  ],
};

describe('the AI chat for one section', () => {
  it('names the row: "Content Section 2"', () => {
    expect(numbered('contentSections.0.contentSection.1', 'Content Section')).toBe(
      'Content Section 2',
    );
    expect(numbered('content.root#x1', 'Quick Facts')).toBe('Quick Facts');
  });

  it('follows its block when rows move, and lets go when it is deleted', () => {
    expect(rowIdAt(doc, 'contentSections.0.contentSection.1')).toBe('b');
    const moved = {
      contentSections: [
        {
          id: 'g1',
          contentSection: [
            doc.contentSections[0]!.contentSection[1],
            doc.contentSections[0]!.contentSection[0],
          ],
        },
      ],
    };
    expect(rowPathById(moved, 'contentSections.0.contentSection.1', 'b')).toBe(
      'contentSections.0.contentSection.0',
    );
    const deleted = {
      contentSections: [{ id: 'g1', contentSection: [doc.contentSections[0]!.contentSection[0]] }],
    };
    expect(rowPathById(deleted, 'contentSections.0.contentSection.1', 'b')).toBeNull();
    // A block in rich text is found by its own id in the path: it does not move.
    expect(rowPathById(doc, 'x.content#id1', 'id1')).toBe('x.content#id1');
  });
});
