import { getListingSources } from "@/cms";
import { nestedContext } from "@/components/blocks/types";
import AuthorView from "@/components/pages/AuthorView";
import { RichText } from "@/components/rich-text/RichText";
import { selectListing } from "@/lib/content/listings";
import { asMedia } from "@/lib/content/media";
import type { Author } from "@/payload/payload-types";

/** Rich text with no page context, as the Storyblok renderer passed nothing to embedded blocks. */
const richText = (value: unknown) =>
  value ? <RichText value={value} context={nestedContext({})} /> : null;

/**
 * An author's profile page. "Latest posts" are the 6 newest insurance articles with this author
 * (the `author` field, not editors or reviewers), without internal ("exclude…") tags, as on
 * Storyblok. A bio section shows whenever its field has a value, as on Storyblok.
 */
export async function AuthorTemplate({ doc }: { doc: Author }) {
  const sources = await getListingSources();
  const image = asMedia(doc.profileImage);

  return (
    <AuthorView
      name={doc.name}
      image={image?.url ? { url: image.url, alt: image.alt } : null}
      shortBio={richText(doc.shortBio)}
      fullBio={richText(doc.fullBio)}
      expertise={richText(doc.expertise)}
      layout={doc.relatedArticleLayout}
      articles={selectListing(sources, {
        collections: ["insurance-pages"],
        authorId: doc.id,
        skipExcluded: true,
        perPage: 6,
      })}
    />
  );
}
