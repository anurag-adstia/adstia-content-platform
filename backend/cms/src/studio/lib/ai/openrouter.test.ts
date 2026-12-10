import { describe, expect, it, vi } from 'vitest';

import { mockPlan } from './mock';
import {
  assistPrompt,
  editPrompt,
  openRouterProvider,
  parseAnswer,
  SCHEMAS,
} from './openrouter';
import type { AiPageBrief, AiPageEditRequest } from './types';

const BRIEF: AiPageBrief = {
  topic: 'pet insurance for older dogs',
  audience: 'dog owners',
  keywords: ['senior dog insurance'],
  tone: 'Friendly',
  template: 'insurance',
};

const reply = (answer: unknown, status = 200) =>
  new Response(
    JSON.stringify(
      status === 200
        ? {
            choices: [
              {
                message: { content: typeof answer === 'string' ? answer : JSON.stringify(answer) },
              },
            ],
          }
        : answer,
    ),
    { status, headers: { 'content-type': 'application/json' } },
  );

function client(...answers: Response[]) {
  const fetchMock = vi.fn<typeof fetch>();
  for (const answer of answers) fetchMock.mockResolvedValueOnce(answer);
  const provider = openRouterProvider({
    apiKey: 'sk-test',
    models: ['a/one:free', 'b/two:free'],
    fetch: fetchMock,
    retryDelaysMs: [0, 0],
  });
  const body = (call = 0) => JSON.parse(String(fetchMock.mock.calls[call]![1]!.body));
  return { provider, fetchMock, body };
}

const PLAN_ANSWER = {
  name: 'Pet insurance for older dogs',
  metaTitle: 'Pet Insurance for Older Dogs',
  metaDescription: 'What senior dog insurance covers.',
  heroHeading: 'Cover your older dog',
  heroSubheading: 'What to know before you buy.',
  sections: [
    { kind: 'text', heading: 'Why age matters', notes: 'premiums and exclusions' },
    { kind: 'faq', heading: 'Common questions', notes: '' },
    { kind: 'bogus', heading: 'Next steps', notes: '' },
  ],
};

describe('the OpenRouter provider', () => {
  it('asks with the key, the model list and a strict schema, and gives a checked plan', async () => {
    const { provider, fetchMock, body } = client(reply(PLAN_ANSWER));
    const plan = await provider.planPage(BRIEF);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect((init!.headers as Record<string, string>).authorization).toBe('Bearer sk-test');
    expect(body()).toMatchObject({
      model: 'a/one:free',
      models: ['a/one:free', 'b/two:free'],
      response_format: { type: 'json_schema', json_schema: { name: 'plan', strict: true } },
      provider: { require_parameters: true },
    });
    expect(body().messages[1].content).toContain('pet insurance for older dogs');

    expect(provider.sample).toBe(false);
    expect(plan.sections.map((s) => [s.id, s.kind])).toEqual([
      ['s1', 'text'],
      ['s2', 'faq'],
      ['s3', 'text'], // an unknown kind becomes text
    ]);
  });

  it('puts the site knowledge in the system message', async () => {
    const { provider, body } = client(reply(PLAN_ANSWER));
    await provider.planPage(BRIEF, {
      blocks: [{ kind: 'rules', label: 'Topic guide: Pet', text: 'Mention waiting periods.' }],
      used: ['Topic: Pet'],
    });
    expect(body().messages[0].content).toContain('Mention waiting periods.');
    expect(body().messages[1].content).not.toContain('Mention waiting periods.');
  });

  it('retries once when the answer is not JSON, then gives up', async () => {
    const retried = client(
      reply('not json'),
      reply(`\`\`\`json\n${JSON.stringify(PLAN_ANSWER)}\n\`\`\``),
    );
    await expect(retried.provider.planPage(BRIEF)).resolves.toMatchObject({
      name: PLAN_ANSWER.name,
    });
    expect(retried.fetchMock).toHaveBeenCalledTimes(2);

    const failing = client(reply('nope'), reply({ sections: [] }));
    await expect(failing.provider.planPage(BRIEF)).rejects.toThrow(/no usable plan/);
    expect(failing.fetchMock).toHaveBeenCalledTimes(2);
  });

  it('turns rate limits, bad keys and no credit into messages for the editor', async () => {
    const rateLimited = () => reply({ error: { code: 429, message: 'Rate limit exceeded' } }, 429);
    const limited = client(rateLimited(), rateLimited(), rateLimited());
    await expect(limited.provider.planPage(BRIEF)).rejects.toThrow(/busy \(rate limited\)/);
    // Asked 3 times (2 retries) before giving up.
    expect(limited.fetchMock).toHaveBeenCalledTimes(3);

    const badKey = client(reply({ error: { code: 401, message: 'No auth' } }, 401));
    await expect(badKey.provider.planPage(BRIEF)).rejects.toThrow(/key is not valid/);

    // An upstream error reported inside a 200.
    const credit = client(reply({ error: { code: 402, message: 'Insufficient credits' } }, 200));
    credit.fetchMock.mockReset();
    credit.fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { code: 402, message: 'Insufficient credits' } }), {
        status: 200,
      }),
    );
    await expect(credit.provider.planPage(BRIEF)).rejects.toThrow(/out of credit/);
  });

  it('says so when the network fails', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'));
    const provider = openRouterProvider({
      apiKey: 'k',
      models: ['m'],
      fetch: fetchMock,
      retryDelaysMs: [0, 0],
    });
    await expect(provider.planPage(BRIEF)).rejects.toThrow(/could not be reached/);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    // One model: no fallback list.
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]!.body)).models).toBeUndefined();
  });

  it('asks again when the model is busy, and names the model that answered', async () => {
    const busy = reply({ error: { code: 503, message: 'Overloaded' } }, 503);
    const insideOk = reply({ error: { code: 429, message: 'Upstream rate limit' } }, 200);
    const answered = new Response(
      JSON.stringify({
        model: 'a/one:free',
        choices: [{ message: { content: JSON.stringify(PLAN_ANSWER) } }],
      }),
      { status: 200 },
    );
    const { provider, fetchMock } = client(busy, insideOk, answered);
    await expect(provider.planPage(BRIEF)).resolves.toMatchObject({ name: PLAN_ANSWER.name });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(provider.models()).toEqual(['a/one:free']);
  });

  it('does not retry a bad key or a timeout', async () => {
    const badKey = client(reply({ error: { code: 401, message: 'No auth' } }, 401));
    await expect(badKey.provider.planPage(BRIEF)).rejects.toThrow(/key is not valid/);
    expect(badKey.fetchMock).toHaveBeenCalledTimes(1);

    const timeout = Object.assign(new Error('timed out'), { name: 'TimeoutError' });
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(timeout);
    const provider = openRouterProvider({ apiKey: 'k', models: ['m'], fetch: fetchMock });
    await expect(provider.planPage(BRIEF)).rejects.toThrow(/took too long/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('copies word for word without randomness, and writes with some', async () => {
    const request: AiPageEditRequest = {
      instruction: 'Lay out the file',
      scope: 'Whole page',
      page: { name: 'P', type: 'insurance', heading: 'H', description: 'D' },
      texts: [],
      canAddSections: true,
    };
    const answer = () => reply({ note: '', questions: [], changes: [] });
    const { provider, body } = client(answer(), answer());
    await provider.editPage({ ...request, exact: { part: 1, parts: 1, pages: 'page 1' } });
    await provider.editPage(request);
    expect(body(0).temperature).toBe(0);
    expect(body(1).temperature).toBe(0.7);
  });

  it('writes the planned sections in order, with the studio’s ids and limits', async () => {
    const plan = mockPlan(BRIEF);
    const sections = plan.sections.map((section, index) => ({
      paragraphs: [`Paragraph for ${section.heading}.`],
      faq: section.kind === 'faq' ? [{ question: 'Is it worth it?', answer: 'Often.' }] : null,
      table: null,
      quickFacts: index === 0 ? { title: 'Ignored', items: ['not a quick facts section'] } : null,
      cta: null,
    }));
    const { provider } = client(reply({ sections }));
    const content = await provider.writePage(BRIEF, plan);

    expect(content.sections.map((s) => s.id)).toEqual(plan.sections.map((s) => s.id));
    const faq = content.sections.find((_, i) => plan.sections[i]!.kind === 'faq');
    if (faq) expect(faq.faq).toEqual([{ question: 'Is it worth it?', answer: 'Often.' }]);
    // Only the kind's own part is kept.
    if (plan.sections[0]!.kind !== 'quickFacts')
      expect(content.sections[0]!.quickFacts).toBeUndefined();
  });

  it('maps edit answers into the shape the studio checks', async () => {
    const request: AiPageEditRequest = {
      instruction: 'Add an FAQ',
      scope: 'Whole page',
      page: { name: 'P', type: 'insurance', heading: 'H', description: 'D' },
      texts: [
        { id: 't1', label: 'Heading', place: 'Hero', text: 'Old', multiline: false, heading: true },
      ],
      canAddSections: true,
    };
    const { provider, body } = client(
      reply({
        note: '',
        changes: [
          { kind: 'text', id: 't1', text: 'New', sectionKind: null, heading: null, content: null },
          {
            kind: 'section',
            id: null,
            text: null,
            sectionKind: 'faq',
            heading: 'FAQ',
            content: {
              paragraphs: ['Intro.'],
              faq: [{ question: 'Q?', answer: 'A.' }],
              table: null,
              quickFacts: null,
              cta: null,
            },
          },
        ],
      }),
    );
    const edit = await provider.editPage(request);
    expect(body().messages[1].content).toContain('"id":"t1"');
    expect(edit.changes[0]).toEqual({ kind: 'text', id: 't1', text: 'New' });
    expect(edit.changes[1]).toMatchObject({
      kind: 'section',
      section: { kind: 'faq', heading: 'FAQ' },
    });
    expect(edit.note).toBeUndefined();
  });

  it('has strict schemas: every property required, nothing extra', () => {
    const walk = (schema: unknown): void => {
      if (!schema || typeof schema !== 'object') return;
      const s = schema as Record<string, unknown>;
      if (s.type === 'object') {
        expect(s.additionalProperties).toBe(false);
        expect(s.required).toEqual(Object.keys(s.properties as object));
      }
      Object.values(s).forEach((value) =>
        Array.isArray(value) ? value.forEach(walk) : walk(value),
      );
    };
    Object.values(SCHEMAS).forEach(walk);
  });

  it('reads JSON with or without a code fence', () => {
    expect(parseAnswer('{"a":1}')).toEqual({ a: 1 });
    expect(parseAnswer('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseAnswer('oops')).toBeUndefined();
    expect(parseAnswer(null)).toBeUndefined();
  });
});

describe('assistPrompt', () => {
  const request = (multiline: boolean) =>
    assistPrompt({
      action: 'rewrite',
      text: 'Pet deductibles guide',
      field: { name: 'name', label: 'Name', multiline },
      place: 'Page',
      page: { name: 'Pet deductibles guide', type: 'insurance', heading: '', description: '' },
    });

  it('keeps disclaimers out of one-line fields, not out of text', () => {
    expect(request(false)).toMatch(/one line .*no disclaimers/);
    expect(request(true)).not.toMatch(/disclaimers/);
  });
});

describe('editPrompt and questions', () => {
  const request: AiPageEditRequest = {
    instruction: 'Improve it',
    scope: 'Whole page',
    page: { name: 'P', type: 'insurance', heading: '', description: '' },
    texts: [],
    canAddSections: true,
  };

  it('lets the AI ask, then tells it what was answered, then stops it asking', () => {
    expect(editPrompt(request)).toMatch(/up to 3 short questions in "questions"/);
    const once = editPrompt({
      ...request,
      conversation: [
        { from: 'ai', text: 'Which part?' },
        { from: 'editor', text: 'The FAQ' },
      ],
    });
    expect(once).toContain('You asked: Which part?');
    expect(once).toContain('The editor answered: The FAQ');
    expect(once).toMatch(/up to 3 short questions/);
    const twice = editPrompt({
      ...request,
      conversation: [
        { from: 'ai', text: 'a?' },
        { from: 'editor', text: 'b' },
        { from: 'ai', text: 'c?' },
        { from: 'editor', text: 'd' },
      ],
    });
    expect(twice).toMatch(/Do not ask questions now/);
    expect(SCHEMAS.edit).toMatchObject({ required: expect.arrayContaining(['questions']) });
  });
});
