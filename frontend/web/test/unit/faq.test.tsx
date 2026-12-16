import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import FaqView from '@/components/bloks/FaqView';

/** FAQ questions are H3s (under the section's H2), with the FAQ structured data kept. */
describe('FaqView', () => {
  const html = renderToStaticMarkup(
    <FaqView
      items={[
        { key: 'a', question: 'Is PIP required?', answer: <p>In some states.</p> },
        { key: 'b', question: 'What does it cost?', answer: <p>It depends.</p> },
      ]}
    />,
  );

  it('puts each question in an H3, its button inside', () => {
    const questions = [...html.matchAll(/<h3[^>]*><button[^>]*>.*?<\/button><\/h3>/g)];
    expect(questions).toHaveLength(2);
    expect(questions[0]![0]).toContain('<span itemProp="name">Is PIP required?</span>');
    expect(questions[0]![0]).toContain('aria-expanded="false"');
  });

  it('keeps the FAQPage, Question and Answer structured data', () => {
    expect(html).toContain('itemType="https://schema.org/FAQPage"');
    expect(html.match(/itemType="https:\/\/schema.org\/Question"/g)).toHaveLength(2);
    expect(html.match(/itemType="https:\/\/schema.org\/Answer"/g)).toHaveLength(2);
  });
});
