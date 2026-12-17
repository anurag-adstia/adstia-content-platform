import { describe, expect, it } from 'vitest';

import { titleAsRead } from './DocumentTitle';

describe('titleAsRead', () => {
  it('matches what document.title returns, so the observer settles', () => {
    expect(titleAsRead('Liability car insurance  · Adstia Studio')).toBe(
      'Liability car insurance · Adstia Studio',
    );
    expect(titleAsRead(' A\n\tB ')).toBe('A B');
    // A non-breaking space is not collapsed by browsers either.
    expect(titleAsRead('A  B')).toBe('A  B');
  });
});
