import { inlineLinks } from '@/lib/content/inlineLinks';

const LINK = 'text-primary-400 underline underline-offset-2 hover:no-underline';

/** Plain text with `[text](url)` and bare https:// links turned into links. */
export default function InlineText({ value }: { value?: string | null }) {
  return inlineLinks(value).map((part, index) =>
    part.kind === 'text' ? (
      part.text
    ) : (
      <a
        key={index}
        href={part.href}
        className={LINK}
        {...(part.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {part.text}
      </a>
    ),
  );
}
