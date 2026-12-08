import {
  META_DESCRIPTION_MAX,
  META_TITLE_MAX,
  type AiPageBrief,
  type AiPageContent,
  type AiPagePlan,
  type AiPlannedSection,
  type AiProvider,
  type AiSectionContent,
} from './types';

/**
 * Sample answers until the AI backend exists (studio-ai.md §3). Deterministic: the same brief
 * gives the same plan, so the flow can be tested. The delay stands in for a model's latency.
 */

const DEFAULT_DELAY_MS = 900;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const SMALL_WORDS = new Set([
  'a',
  'an',
  'and',
  'as',
  'at',
  'by',
  'for',
  'in',
  'of',
  'on',
  'or',
  'the',
  'to',
  'vs',
]);

/** "car insurance for new drivers" → "Car Insurance for New Drivers". */
export const titleCase = (text: string) =>
  text
    .trim()
    .split(/\s+/)
    .map((word, index) =>
      index > 0 && SMALL_WORDS.has(word.toLowerCase())
        ? word.toLowerCase()
        : word[0]!.toUpperCase() + word.slice(1),
    )
    .join(' ');

/** At most `max` characters, cut at a word, with no dangling punctuation. */
export function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  // The word at the limit is whole when a space or punctuation follows it.
  const whole = /[\s,.;:!?]/.test(clean[max]!) ? cut : cut.slice(0, cut.lastIndexOf(' '));
  return whole.replace(/[\s,.;:–—-]+$/, '') || cut;
}

const year = () => new Date().getFullYear();

export function mockPlan(brief: AiPageBrief): AiPagePlan {
  const topic = titleCase(brief.topic);
  const audience = brief.audience.trim() || 'drivers';
  const keyword = brief.keywords[0] ?? brief.topic.trim().toLowerCase();
  const carrier = brief.template === 'carrier';

  const sections: Omit<AiPlannedSection, 'id'>[] = carrier
    ? [
        {
          kind: 'text',
          heading: `${topic}: Our Verdict`,
          notes: 'Who it suits, in two short paragraphs.',
        },
        {
          kind: 'quickFacts',
          heading: 'Quick Facts',
          notes: 'Founded, coverage area, ratings, discounts.',
        },
        {
          kind: 'table',
          heading: `${topic} Rates Compared`,
          notes: 'Average premiums by driver profile.',
        },
        { kind: 'text', heading: 'Coverage Options', notes: 'Standard and optional coverages.' },
        {
          kind: 'faq',
          heading: 'Frequently Asked Questions',
          notes: `Common questions from ${audience}.`,
        },
        { kind: 'cta', heading: 'Compare Quotes', notes: 'Invite the reader to compare rates.' },
      ]
    : [
        {
          kind: 'text',
          heading: `What Is ${topic}?`,
          notes: `Plain-language overview for ${audience}.`,
        },
        {
          kind: 'quickFacts',
          heading: 'Key Facts at a Glance',
          notes: 'Four facts worth knowing first.',
        },
        { kind: 'table', heading: `${topic}: Costs Compared`, notes: 'Typical costs by option.' },
        {
          kind: 'text',
          heading: `How to Save on ${topic}`,
          notes: `Practical tips around "${keyword}".`,
        },
        {
          kind: 'faq',
          heading: 'Frequently Asked Questions',
          notes: `Common questions from ${audience}.`,
        },
        { kind: 'cta', heading: 'Get Your Quotes', notes: 'Invite the reader to compare rates.' },
      ];

  return {
    name: topic,
    metaTitle: clip(`${topic}: ${carrier ? 'Review' : 'Guide'} for ${year()}`, META_TITLE_MAX),
    metaDescription: clip(
      `Everything ${audience} need to know about ${brief.topic.trim().toLowerCase()}: costs, ` +
        `coverage, discounts and answers to common questions, explained simply.`,
      META_DESCRIPTION_MAX,
    ),
    heroHeading: carrier ? `${topic} Review (${year()})` : `${topic}: The Complete Guide`,
    heroSubheading: `A clear, up-to-date look at ${brief.topic.trim().toLowerCase()} for ${audience}, with real costs and practical tips.`,
    sections: sections.map((section, index) => ({ ...section, id: `s${index + 1}` })),
  };
}

function mockSection(brief: AiPageBrief, section: AiPlannedSection): AiSectionContent {
  const topic = brief.topic.trim().toLowerCase();
  const audience = brief.audience.trim() || 'drivers';
  const paragraphs = [
    `${section.heading} matters because ${topic} decisions affect what ${audience} pay every month. ${section.notes}`,
    `This is sample text written by the studio's AI preview. Replace it with real, checked facts before publishing.`,
  ];
  const content: AiSectionContent = { id: section.id, paragraphs };
  switch (section.kind) {
    case 'faq':
      content.paragraphs = [`Answers to the questions ${audience} ask most about ${topic}.`];
      content.faq = [
        {
          question: `How much does ${topic} cost?`,
          answer:
            'Costs depend on your location, record and coverage. Compare at least three quotes.',
        },
        {
          question: `What affects ${topic} rates the most?`,
          answer: 'Driving record, age, vehicle and where you live usually matter most.',
        },
        {
          question: `How can I lower my ${topic} costs?`,
          answer:
            'Bundle policies, raise your deductible and ask about every discount you qualify for.',
        },
      ];
      break;
    case 'table':
      content.paragraphs = [`How the main options compare for ${audience}.`];
      content.table = {
        title: section.heading,
        header: ['Option', 'Typical cost', 'Best for'],
        rows: [
          ['Minimum coverage', '$45/month', 'Tight budgets'],
          ['Standard coverage', '$110/month', 'Most drivers'],
          ['Full coverage', '$180/month', 'Newer or financed cars'],
        ],
      };
      break;
    case 'quickFacts':
      content.paragraphs = [];
      content.quickFacts = {
        title: section.heading,
        items: [
          `Most ${audience} can save by comparing quotes every year.`,
          'Rates vary widely between states and carriers.',
          'Discounts often add up to 10–25% off.',
          'Your driving record has the biggest single effect.',
        ],
      };
      break;
    case 'cta':
      content.paragraphs = [];
      content.cta = {
        heading: section.heading,
        subheading: `Compare ${topic} quotes from top carriers in minutes.`,
      };
      break;
    case 'text':
      break;
  }
  return content;
}

export function mockContent(brief: AiPageBrief, plan: AiPagePlan): AiPageContent {
  return { sections: plan.sections.map((section) => mockSection(brief, section)) };
}

export function mockProvider(delayMs = DEFAULT_DELAY_MS): AiProvider {
  return {
    sample: true,
    async planPage(brief) {
      await wait(delayMs);
      return mockPlan(brief);
    },
    async writePage(brief, plan) {
      // Writing takes longer than planning, as it will with a model.
      await wait(delayMs * 1.5);
      return mockContent(brief, plan);
    },
  };
}
