import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { DEFAULT_JITSU_SCRIPT, TrackingHead, jitsuScriptUrl } from '@/components/Tracking';

describe('Jitsu script URL', () => {
  it('uses Adstia’s server when the site sets none', () => {
    expect(jitsuScriptUrl(undefined)).toBe(DEFAULT_JITSU_SCRIPT);
    expect(jitsuScriptUrl('  ')).toBe(DEFAULT_JITSU_SCRIPT);
  });

  it('keeps a full script URL and adds /p.js to a bare host', () => {
    expect(jitsuScriptUrl('https://t.example.com/s/lib.js')).toBe('https://t.example.com/s/lib.js');
    expect(jitsuScriptUrl('https://t.example.com')).toBe('https://t.example.com/p.js');
  });

  it('ignores a value that is not an https URL', () => {
    expect(jitsuScriptUrl('http://t.example.com/p.js')).toBe(DEFAULT_JITSU_SCRIPT);
    expect(jitsuScriptUrl('javascript:alert(1)')).toBe(DEFAULT_JITSU_SCRIPT);
    expect(jitsuScriptUrl('t.example.com')).toBe(DEFAULT_JITSU_SCRIPT);
  });
});

describe('TrackingHead', () => {
  const head = (enabled: boolean) =>
    renderToStaticMarkup(<TrackingHead tracking={null} enabled={enabled} />);

  it('on a live host, loads Jitsu with Adstia’s server', () => {
    const html = head(true);
    expect(html).toContain('jitsu-script.js');
    expect(html).toContain(`"JITSU_EVENT_URL":"${DEFAULT_JITSU_SCRIPT}"`);
  });

  it('locally and in previews, leaves Jitsu out (no test events, no console error)', () => {
    const html = head(false);
    expect(html).not.toContain('jitsu-script.js');
    expect(html).toContain('adstia-scripts.js');
  });
});
