import Button from '@/components/ui/Button';
import ContentSectionView from '@/components/bloks/ContentSectionView';
import SourcesSectionView from '@/components/bloks/SourcesSectionView';
import { RichText } from '@/components/rich-text/RichText';
import { linkHref } from '@/lib/content/links';
import { hasRichText } from '@/lib/content/richText';

import { nestedContext, type BlockProps } from './types';

/** contentSection and nestedContentSection (the same section, embedded in rich text). */
export function ContentSectionBlock({
  block,
  context,
}: BlockProps<'contentSection'> | BlockProps<'nestedContentSection'>) {
  return (
    <ContentSectionView
      anchor={context.tocAnchors?.get(block) ?? block.anchor}
      content={
        hasRichText(block.content) ? (
          <RichText value={block.content} context={context} />
        ) : undefined
      }
    />
  );
}

/** sources. Its author box is not shown, as on Storyblok (no author was ever passed to it). */
export function SourcesBlock({ block, context }: BlockProps<'sources'>) {
  return (
    <SourcesSectionView
      title={block.title}
      content={
        hasRichText(block.content) ? (
          <RichText value={block.content} context={nestedContext(context)} />
        ) : undefined
      }
    />
  );
}

/** button. Like the Storyblok version, it does not open in a new tab. */
export function ButtonBlock({ block }: BlockProps<'button'>) {
  return (
    <div>
      <Button
        text={block.ButtonText}
        href={linkHref(block.ButtonUrl)}
        width={block.buttonWidth ?? undefined}
        variant={block.variant ?? undefined}
      />
    </div>
  );
}
