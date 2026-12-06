import { describe, expect, it } from 'vitest';

import { hostnameOf, isLocalHost, toPagePath } from '@/cms';

describe('toPagePath', () => {
  it.each([
    ['/', '/'],
    ['', '/'],
    ['/car-insurance/', '/car-insurance'],
    ['car-insurance/gap', '/car-insurance/gap'],
  ])('%j → %j', (input, expected) => {
    expect(toPagePath(input)).toBe(expected);
  });

  it('never serves system paths from the CMS', () => {
    expect(toPagePath('/.well-known/security.txt')).toBeNull();
    expect(toPagePath('/api/media')).toBeNull();
    expect(toPagePath('/api')).toBeNull();
    expect(toPagePath('/_next/static/x')).toBeNull();
    expect(toPagePath('/apis')).toBe('/apis');
  });
});

describe('hosts', () => {
  it('drops the port and lowercases', () => {
    expect(hostnameOf('Affordableplans.Localhost:3000')).toBe('affordableplans.localhost');
    expect(hostnameOf(null)).toBe('');
  });

  it('treats localhost and *.localhost as local', () => {
    expect(isLocalHost('localhost')).toBe(true);
    expect(isLocalHost('affordableplans.localhost')).toBe(true);
    expect(isLocalHost('127.0.0.1')).toBe(true);
    expect(isLocalHost('affordableplans.net')).toBe(false);
  });
});
