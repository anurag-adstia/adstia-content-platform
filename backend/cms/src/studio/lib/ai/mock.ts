import {
  type AiAssistAnswer,
  type AiAssistRequest,
  META_DESCRIPTION_MAX,
  META_TITLE_MAX,
  type AiPageBrief,
  type AiPageContent,
  type AiPagePlan,
  type AiPlannedSection,
  type AiSectionContent,
} from './types';

/**
 * Sample answers until the AI backend exists (studio-ai.md §3). Deterministic: the same brief
 * gives the same plan, so the flow can be tested. mock-provider.ts adds a model's latency.
 */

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

export const year = () => new Date().getFullYear();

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
        { kind: 'cards', heading: `Why Drivers Choose ${topic}`, notes: 'Three strengths.' },
        { kind: 'barChart', heading: 'Yearly Rates by Coverage', notes: 'Sample yearly rates.' },
        { kind: 'accordion', heading: 'Claims, Step by Step', notes: 'How a claim works.' },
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
        { kind: 'cards', heading: 'What to Know First', notes: 'Three short points.' },
        { kind: 'barChart', heading: 'Yearly Costs by Coverage', notes: 'Sample yearly costs.' },
        { kind: 'accordion', heading: 'Your Options Explained', notes: 'Each option in brief.' },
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

export function mockSection(brief: AiPageBrief, section: AiPlannedSection): AiSectionContent {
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
    case 'cards':
      content.paragraphs = [`What ${audience} should know about ${topic}.`];
      content.cards = [
        { title: 'Compare quotes', text: 'Prices differ a lot between carriers.', icon: 'Scale' },
        { title: 'Ask for discounts', text: 'Many go unclaimed unless you ask.', icon: 'Tag' },
        {
          title: 'Review yearly',
          text: 'Your needs change; so should your policy.',
          icon: 'Calendar',
        },
      ];
      break;
    case 'accordion':
      content.paragraphs = [`Quick answers about ${topic}.`];
      content.accordion = [
        { title: `Who needs ${topic}?`, text: 'Most drivers who own or regularly drive a car.' },
        {
          title: 'Can I change my policy later?',
          text: 'Yes, most carriers let you change it any time.',
        },
      ];
      break;
    case 'barChart':
      content.paragraphs = [`Sample yearly costs for ${audience}. Not a quote.`];
      content.barChart = {
        title: section.heading,
        bars: [
          { label: 'Minimum coverage', value: '$540' },
          { label: 'Standard coverage', value: '$1,320' },
          { label: 'Full coverage', value: '$2,160' },
        ],
        footnote: 'Sample figures for the preview only.',
      };
      break;
    case 'text':
      // Structure as the AI writes it: a sub-heading, a bullet list and a numbered list.
      content.paragraphs = [
        paragraphs[0]!,
        '### Before you compare',
        '- Have your driving record at hand.',
        '- Know the coverage you need.',
        '1. Get at least three quotes.',
        '2. Ask about every discount.',
        paragraphs[1]!,
      ];
      break;
  }
  return content;
}

export function mockContent(brief: AiPageBrief, plan: AiPagePlan): AiPageContent {
  return { sections: plan.sections.map((section) => mockSection(brief, section)) };
}

// ✨ on text fields (§5): plausible, deterministic rewordings so the flow can be tried.

const SWAPS: [RegExp, string][] = [
  [/\bcheap\b/gi, 'affordable'],
  [/\bimportant\b/gi, 'key'],
  [/\bchoose\b/gi, 'pick'],
  [/\beasy\b/gi, 'simple'],
  [/\bbig\b/gi, 'large'],
  [/\bhelp\b/gi, 'support'],
  [/\bbest\b/gi, 'top'],
  [/\blower\b/gi, 'reduce'],
  [/\bbuy\b/gi, 'get'],
  [/\bquick\b/gi, 'fast'],
];

const FILLERS = /\b(very|really|actually|just|basically|simply|quite|in order)\s+/gi;

/** Keeps the case of the word it replaces ("Cheap" → "Affordable"). */
const swapWords = (text: string) =>
  SWAPS.reduce(
    (out, [pattern, to]) =>
      out.replace(pattern, (word) =>
        word[0] === word[0]!.toUpperCase() ? to[0]!.toUpperCase() + to.slice(1) : to,
      ),
    text,
  );

const sentencesOf = (text: string) =>
  text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

const upperFirst = (text: string) => (text ? text[0]!.toUpperCase() + text.slice(1) : text);
const lowerFirst = (text: string) =>
  // "Car insurance…" → "car insurance…", but "SR-22…" and "I…" stay.
  /^[A-Z][a-z]/.test(text) ? text[0]!.toLowerCase() + text.slice(1) : text;
export const bare = (text: string) => text.replace(/[\s.!?:;,]+$/, '');
const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

/** Spacing, doubled words, "i", capitals after a full stop, a closing full stop in prose. */
export function fixGrammar(text: string, multiline: boolean): string {
  const fixed = text
    .split('\n')
    .map((line) =>
      line
        .replace(/[ \t]+/g, ' ')
        .replace(/\s+([,.;:!?])/g, '$1')
        .replace(/([,;:])(?=\S)/g, '$1 ')
        // "low.it is" → "low. it is" (not "3.5" or "e.g.").
        .replace(/([a-z]{2}[.!?])(?=[a-z]{2})/gi, '$1 ')
        .replace(/\b(\w+)\s+\1\b/gi, '$1')
        .replace(/\bi\b/g, 'I')
        .replace(
          /(^|[.!?]\s+)([a-z])/g,
          (_, before: string, letter: string) => before + letter.toUpperCase(),
        )
        .trim(),
    )
    .join('\n')
    .trim();
  return multiline && fixed ? sentence(fixed) : fixed;
}

const TONE_LINES = {
  Friendly: {
    prose: (text: string) => [
      `Good news: ${lowerFirst(text)}`,
      `${sentence(text)} We're here to help you every step of the way.`,
    ],
    line: (text: string) => [`${text}, Made Easy`, `Your Friendly Guide to ${text}`],
  },
  Expert: {
    prose: (text: string) => [
      `Industry data shows that ${lowerFirst(text)}`,
      `${sentence(text)} Our analysts review these figures every year.`,
    ],
    line: (text: string) => [`${text}: An Expert Analysis`, `${text}, Reviewed by Experts`],
  },
  'Plain and simple': {
    prose: (text: string) => [
      sentencesOf(text.replace(FILLERS, ''))[0] ?? text,
      swapWords(text.replace(FILLERS, '')),
    ],
    line: (text: string) => [`${text}, Simply Explained`, `${text} in Plain English`],
  },
  Persuasive: {
    prose: (text: string) => [
      `${sentence(text)} Compare quotes today and start saving.`,
      `Don't overpay: ${lowerFirst(text)}`,
    ],
    line: (text: string) => [`Save More on ${text}`, `${text}: Don't Overpay`],
  },
} as const;

export function mockAssist(request: AiAssistRequest): AiAssistAnswer {
  const { action, field, page } = request;
  const text = request.text.trim();
  const prose = field.multiline;
  const topic = titleCase(bare(page.name || page.heading || field.label));
  const lowTopic = topic.toLowerCase();
  const asked = /question/i.test(field.label) || /question/i.test(request.place);
  const line = bare(text);
  let options: string[];

  switch (action) {
    case 'write':
      if (field.name === 'metaTitle') {
        options = [
          `${topic}: Guide for ${year()}`,
          `${topic} (${year()}): Costs and Tips`,
          `${topic}, Explained`,
        ];
      } else if (field.name === 'metaDescription') {
        options = [
          `Everything you need to know about ${lowTopic}: costs, coverage, discounts and answers to common questions.`,
          `Compare ${lowTopic} options, see typical costs and learn simple ways to save.`,
          `A clear guide to ${lowTopic}, with real costs and practical tips.`,
        ];
      } else if (asked) {
        options = [
          `How much does ${lowTopic} cost?`,
          `What affects ${lowTopic} rates?`,
          `How can I save on ${lowTopic}?`,
        ];
      } else if (prose) {
        options = [
          `${topic} affects what you pay and what you are covered for. Here is what to know before you choose.`,
          `Choosing ${lowTopic} is easier when you know the basics. This guide covers costs, coverage and ways to save.`,
          `Rates for ${lowTopic} vary widely, so comparing quotes is the surest way to save.`,
        ];
      } else {
        options = [
          `${topic}: What You Need to Know`,
          `A Simple Guide to ${topic}`,
          `How to Save on ${topic}`,
        ];
      }
      break;
    case 'rewrite':
      options = prose
        ? [
            swapWords(text),
            `In short: ${lowerFirst(text)}`,
            sentencesOf(text).length > 1
              ? [...sentencesOf(text).slice(1), sentencesOf(text)[0]!].join(' ')
              : `${sentence(text)} Here is what that means for you.`,
          ]
        : line.endsWith('?') || text.endsWith('?')
          ? [swapWords(text), `What should you know about ${lowerFirst(line)}?`]
          : [swapWords(text), `Understanding ${line}`, `${line}: What to Know`];
      break;
    case 'shorten': {
      const lean = text.replace(FILLERS, '');
      options = [
        ...(prose && sentencesOf(text).length > 1 ? [sentencesOf(lean)[0]!] : []),
        lean,
        clip(lean, Math.max(20, Math.round(lean.length * 0.6))),
      ];
      break;
    }
    case 'expand':
      options = prose
        ? [
            `${sentence(text)} Rates depend on your location, driving record and the coverage you choose.`,
            `${sentence(text)} Comparing at least three quotes is the simplest way to find the right price.`,
          ]
        : [
            `${line}: Costs, Coverage and Tips`,
            `${line} — and How to Save`,
            `${line} in ${year()}`,
          ];
      break;
    case 'fixGrammar':
      options = [fixGrammar(text, prose)];
      break;
    case 'tone': {
      const lines = TONE_LINES[request.tone ?? 'Friendly'];
      options = prose ? [...lines.prose(text)] : [...lines.line(line)];
      break;
    }
  }

  const limit = field.maxLength;
  return {
    options: options.map((option) => {
      const fitted = limit ? clip(option, limit) : option;
      return prose ? fitted : upperFirst(fitted);
    }),
  };
}
