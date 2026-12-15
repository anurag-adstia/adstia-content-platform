import { BlockRenderer } from '@/components/blocks/BlockRenderer';
import type { BlockContext } from '@/components/blocks/types';
import { StudioRegion } from '@/components/studio/StudioRegion';
import ArticleLayoutView from '@/components/ui/ArticleLayoutView';
import type { Bylines } from '@/components/ui/byline';
import { RelatedArticles } from '@/components/ui/RelatedArticles';

import {
  groupAnchors,
  tocItems,
  type articleDates,
  type ContentGroup,
  type relatedArticlesProps,
} from './article';

/**
 * An article's content groups, each with its table of contents, bylines (when shown at the top
 * of each group) and related articles. Rendered by the article template and by the Article body
 * block (dynamic-pages.md §3); `regionPath` is where the groups live in the document, for the
 * studio ("contentSections", or "<block path>.groups").
 */
export function ArticleGroups({
  groups,
  regionPath,
  context,
  related,
  postHeader,
  page,
}: {
  groups: readonly ContentGroup[] | null | undefined;
  regionPath: string;
  context: BlockContext;
  related: ReturnType<typeof relatedArticlesProps>;
  postHeader: { bylines: Bylines; dates: ReturnType<typeof articleDates> } | null;
  /** What the page renders, so section anchors are unique on it (tocAnchors). */
  page?: unknown;
}) {
  const list = groups ?? [];
  // Blocks are passed as they are (the studio finds a block's path by its object); content
  // sections read their anchor from the context.
  const tocAnchors = groupAnchors(list, page);
  const sectionContext = { ...context, tocAnchors };
  return list.map((group, index) =>
    group.contentSection?.length ? (
      <StudioRegion key={group.id ?? index} path={`${regionPath}.${index}`} label="Section group">
        <ArticleLayoutView
          key={group.id ?? index}
          tocItems={tocItems(group, tocAnchors)}
          postHeader={postHeader}
          bgColor={group.bgColor}
          padding={group.padding}
          related={<RelatedArticles {...related} />}
        >
          {group.contentSection.map((block, blockIndex) => (
            <BlockRenderer key={block.id ?? blockIndex} block={block} context={sectionContext} />
          ))}
        </ArticleLayoutView>
      </StudioRegion>
    ) : null,
  );
}
