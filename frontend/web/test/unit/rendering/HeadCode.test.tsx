import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { HeadCode, propsOf } from '../../../src/components/HeadCode';

const CODE =
  '<script async src="https://w.example/x.js" onload="go()"></script>\n' +
  '<script>window.a = 1 < 2;</script>\n' +
  '<link rel="preconnect" href="https://w.example" crossorigin>';

describe('HeadCode', () => {
  it('renders the meta tags and the custom code', () => {
    const html = renderToStaticMarkup(
      <HeadCode
        metaTags={[
          { attribute: 'name', key: 'facebook-domain-verification', content: 'abc' },
          { attribute: 'property', key: 'fb:app_id', content: '99' },
          { attribute: 'http-equiv', key: 'x-ua-compatible', content: 'IE=edge' },
          { attribute: 'name', key: '', content: 'skipped' },
        ]}
        customCode={CODE}
        includeCode
      />,
    );
    expect(html).toContain('<meta name="facebook-domain-verification" content="abc"/>');
    expect(html).toContain('<meta property="fb:app_id" content="99"/>');
    expect(html).toContain('<meta http-equiv="x-ua-compatible" content="IE=edge"/>');
    expect(html).not.toContain('skipped');
    expect(html).toContain('<script>window.a = 1 < 2;</script>');
    expect(html).toContain('https://w.example/x.js');
    expect(html).not.toContain('go()');
    expect(html).toContain('<link rel="preconnect" href="https://w.example" crossorigin=""/>');
  });

  it('leaves the custom code out of the studio preview', () => {
    const html = renderToStaticMarkup(
      <HeadCode
        metaTags={[{ attribute: 'name', key: 'a', content: 'b' }]}
        customCode={CODE}
        includeCode={false}
      />,
    );
    expect(html).toBe('<meta name="a" content="b"/>');
  });
});

describe('propsOf', () => {
  it('uses React names and drops handlers and style strings', () => {
    expect(
      propsOf({ async: '', crossorigin: 'anonymous', onload: 'x()', style: 'a:b', 'data-id': '1' }),
    ).toEqual({ async: true, crossOrigin: 'anonymous', 'data-id': '1' });
  });
});
