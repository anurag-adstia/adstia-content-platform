import { describe, expect, it } from 'vitest';

import { blocksWholeSite, validateRobotsTxt } from './robotsTxt';

describe('blocksWholeSite', () => {
  it('finds Disallow: / for every crawler', () => {
    expect(blocksWholeSite('User-agent: *\nDisallow: /')).toBe(true);
    expect(blocksWholeSite('user-agent: Googlebot\nUser-Agent: *\r\ndisallow:/ # all')).toBe(true);
  });

  it('allows path rules and rules for one crawler', () => {
    expect(blocksWholeSite('User-agent: *\nDisallow: /test\nAllow: /')).toBe(false);
    expect(blocksWholeSite('User-agent: GPTBot\nDisallow: /')).toBe(false);
    expect(blocksWholeSite('User-agent: *\nDisallow:')).toBe(false);
    expect(blocksWholeSite('# User-agent: *\n# Disallow: /')).toBe(false);
  });

  it('starts a new group at a user-agent after rules', () => {
    expect(blocksWholeSite('User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /')).toBe(
      false,
    );
  });
});

describe('validateRobotsTxt', () => {
  it('passes empty and ordinary text, refuses blocking the whole site', () => {
    expect(validateRobotsTxt(null)).toBe(true);
    expect(validateRobotsTxt('User-agent: *\nDisallow: /private')).toBe(true);
    expect(validateRobotsTxt('User-agent: *\nDisallow: /')).toMatch(/whole site/);
  });
});
