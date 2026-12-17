import { describe, expect, it } from 'vitest';

import { evaluateShowRule, type ShowRule } from './showWhen.js';

describe('evaluateShowRule', () => {
  const doc = { template: 'legal', relatedMode: 'manual' };

  it('tests a document value against a list', () => {
    expect(evaluateShowRule({ field: 'template', in: ['legal', 'home'] }, doc, {})).toBe(true);
    expect(evaluateShowRule({ field: 'template', in: ['home'] }, doc, {})).toBe(false);
    expect(evaluateShowRule({ field: 'template', notIn: ['home'] }, doc, {})).toBe(true);
    expect(evaluateShowRule({ field: 'template', notIn: ['legal'] }, doc, {})).toBe(false);
  });

  it('reads siblings when asked', () => {
    const rule: ShowRule = { field: 'type', from: 'siblings', in: ['custom'] };
    expect(evaluateShowRule(rule, { type: 'reference' }, { type: 'custom' })).toBe(true);
    expect(evaluateShowRule(rule, { type: 'custom' }, { type: 'reference' })).toBe(false);
  });

  it('tests for a value being set', () => {
    const rule: ShowRule = { field: 'legacyId', truthy: true };
    expect(evaluateShowRule(rule, { legacyId: 'storyblok:x' }, {})).toBe(true);
    expect(evaluateShowRule(rule, { legacyId: '' }, {})).toBe(false);
    expect(evaluateShowRule(rule, undefined, undefined)).toBe(false);
  });

  it('combines rules with any', () => {
    const rule: ShowRule = {
      any: [
        { field: 'statePage', from: 'siblings', truthy: true },
        { field: 'stateList', from: 'siblings', truthy: true },
      ],
    };
    expect(evaluateShowRule(rule, {}, { stateList: 'TX' })).toBe(true);
    expect(evaluateShowRule(rule, {}, {})).toBe(false);
  });
  it('counts a list as truthy only when it has something in it', () => {
    const rule = { field: 'body', truthy: true } as const;
    expect(evaluateShowRule(rule, { body: [] }, {})).toBe(false);
    expect(evaluateShowRule(rule, { body: [{ blockType: 'hero' }] }, {})).toBe(true);
    expect(evaluateShowRule(rule, {}, {})).toBe(false);
  });

  it('tests for a value being empty, and combines rules with all', () => {
    const rule: ShowRule = {
      all: [
        { field: 'template', in: ['about'] },
        { field: 'body', falsy: true },
      ],
    };
    expect(evaluateShowRule(rule, { template: 'about', body: [] }, {})).toBe(true);
    expect(evaluateShowRule(rule, { template: 'about', body: [{ blockType: 'hero' }] }, {})).toBe(
      false,
    );
    expect(evaluateShowRule(rule, { template: 'home' }, {})).toBe(false);
  });

  it('tests for a list holding a value', () => {
    const rule: ShowRule = { field: 'typeFeatures', includes: 'article' };
    expect(evaluateShowRule(rule, { typeFeatures: ['article', 'carrierReview'] }, {})).toBe(true);
    expect(evaluateShowRule(rule, { typeFeatures: ['homepage'] }, {})).toBe(false);
    expect(evaluateShowRule(rule, {}, {})).toBe(false);
  });

  it('inverts a rule with not', () => {
    const rule: ShowRule = { not: { field: 'typeFeatures', includes: 'homepage' } };
    expect(evaluateShowRule(rule, { typeFeatures: ['homepage'] }, {})).toBe(false);
    expect(evaluateShowRule(rule, { typeFeatures: [] }, {})).toBe(true);
  });
});
