import type { StudioField } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import { assistable, checkAssist, lengthLimitOf, tidyOptions } from './assist';
import { fixGrammar, mockAssist } from './mock';
import { AI_ASSIST_ACTIONS, AI_TONES, type AiAssistRequest } from './types';

const text = (name: string, more: Partial<StudioField> = {}): StudioField => ({
  type: 'text',
  name,
  ...more,
});

const REQUEST: AiAssistRequest = {
  action: 'rewrite',
  text: 'Cheap car insurance is very important for new drivers. It is easy to compare.',
  field: { name: 'subheading', label: 'Subheading', multiline: true },
  place: 'Hero section',
  page: {
    name: 'Car Insurance for New Drivers',
    type: 'Insurance guide',
    heading: 'Car Insurance for New Drivers: The Complete Guide',
    description: '',
  },
};

describe('which fields get ✨', () => {
  it('offers it on prose and skips data', () => {
    for (const name of ['heading', 'question', 'ctaText', 'jobTitle', 'metaTitle']) {
      expect(assistable(text(name), name, 'pages'), name).toBe(true);
    }
    expect(assistable({ type: 'textarea', name: 'shortBio' }, 'shortBio', 'authors')).toBe(true);
    for (const name of [
      'url',
      'ctaUrl',
      'anchor',
      'clarityProjectId',
      'postalCode',
      'telephone',
      'value',
    ]) {
      expect(assistable(text(name), name, 'pages'), name).toBe(false);
    }
  });

  it('skips tag lists, read-only and non-text fields', () => {
    expect(assistable(text('keywords', { hasMany: true }), 'keywords', 'pages')).toBe(false);
    expect(assistable(text('heading', { readOnly: true }), 'heading', 'pages')).toBe(false);
    expect(assistable({ type: 'number', name: 'heading' }, 'heading', 'pages')).toBe(false);
    expect(assistable({ type: 'richText', name: 'content' }, 'content', 'pages')).toBe(false);
    expect(
      assistable(
        { type: 'textarea', name: 'extraSchema', appearance: 'code' },
        'extraSchema',
        'pages',
      ),
    ).toBe(false);
  });

  it("offers it on the page's name, not on a person's or a file's", () => {
    expect(assistable(text('name'), 'name', 'pages')).toBe(true);
    expect(assistable(text('name'), 'name', 'authors')).toBe(false);
    expect(assistable(text('name'), 'blocks.0.name', 'pages')).toBe(false);
    expect(assistable(text('docName'), 'docName', 'pages')).toBe(false);
  });

  it('knows hard limits and SEO advice', () => {
    expect(lengthLimitOf({ name: 'x', maxLength: 30 })).toEqual({ max: 30, hard: true });
    expect(lengthLimitOf({ name: 'metaTitle' })).toEqual({ max: 60, hard: false });
    expect(lengthLimitOf({ name: 'metaDescription' })).toEqual({ max: 160, hard: false });
    expect(lengthLimitOf({ name: 'heading' })).toBeNull();
  });
});

describe('checking a request', () => {
  it('accepts a good one and keeps a textarea’s line breaks', () => {
    const checked = checkAssist({ ...REQUEST, text: '  One.\nTwo.  ' });
    expect(checked).toMatchObject({ ok: true, value: { text: 'One.\nTwo.', action: 'rewrite' } });
  });

  it('refuses unknown actions, and text actions on an empty field', () => {
    expect(checkAssist({ ...REQUEST, action: 'delete' }).ok).toBe(false);
    expect(checkAssist({ ...REQUEST, text: ' ' }).ok).toBe(false);
    expect(checkAssist({ ...REQUEST, action: 'write', text: '' }).ok).toBe(true);
    expect(checkAssist(null).ok).toBe(false);
  });

  it('keeps a tone only for tone, and only a known one', () => {
    const tone = checkAssist({ ...REQUEST, action: 'tone', tone: 'Shouty' });
    expect(tone).toMatchObject({ ok: true, value: { tone: AI_TONES[0] } });
    const rewrite = checkAssist({ ...REQUEST, tone: 'Expert' });
    expect(rewrite.ok && rewrite.value.tone).toBeUndefined();
  });
});

describe('answers', () => {
  it('keeps at most three new, different options', () => {
    expect(tidyOptions(['a', 'a', ' b ', 'same', '', 4, 'c', 'd'], 'same', false)).toEqual([
      'a',
      'b',
      'c',
    ]);
    expect(tidyOptions('nope', '', false)).toEqual([]);
  });

  it('answers every action, within a hard limit', () => {
    for (const action of AI_ASSIST_ACTIONS) {
      for (const multiline of [true, false]) {
        const request = {
          ...REQUEST,
          action,
          tone: 'Persuasive' as const,
          field: { ...REQUEST.field, multiline, maxLength: 70 },
        };
        const options = tidyOptions(mockAssist(request).options, request.text, multiline);
        expect(options.length, `${action} ${multiline}`).toBeGreaterThan(0);
        for (const option of options) expect(option.length).toBeLessThanOrEqual(70);
      }
    }
  });

  it('fixes common slips', () => {
    expect(fixGrammar('i think  the the rate is low .it is fair', true)).toBe(
      'I think the rate is low. It is fair.',
    );
    expect(fixGrammar('Compare Quotes', false)).toBe('Compare Quotes');
  });
});
