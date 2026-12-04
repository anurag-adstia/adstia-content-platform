import { storyblokEditable, SbBlokData } from "@storyblok/react";
import { ProIcon, ConIcon } from "@/icons";

interface ListItemBlok extends SbBlokData {
  _uid: string;
  component: "listItem";
  item: string;
}

interface ProsConsBlok extends SbBlokData {
  _uid: string;
  component: "prosconsBlok";
  prosTitle?: string;
  consTitle?: string;
  pros?: ListItemBlok[];
  cons?: ListItemBlok[];
}

export type ProsConsItem = { key: string; item: string };

function renderListItem(entry: ProsConsItem, type: "pros" | "cons" = "pros") {
  const isCons = type === "cons";

  return (
    <li key={entry.key} className="flex items-start gap-3">
      {isCons ? <ConIcon /> : <ProIcon />}

      {/* Text */}
      <span className="text-sm leading-relaxed">{entry.item}</span>
    </li>
  );
}

/** Pros and cons. Neutral props, shared by Storyblok and the CMS. */
export function ProsConsView({
  prosTitle,
  consTitle,
  pros,
  cons,
  editable = {},
}: {
  prosTitle?: string | null;
  consTitle?: string | null;
  pros?: ProsConsItem[];
  cons?: ProsConsItem[];
  editable?: Record<string, string>;
}) {
  return (
    <div
      {...editable}
      className="prosConsWrapper bg-neutrals-50 border-neutrals-200 grid rounded-[14px] border md:grid-cols-2"
    >
      <div className="pros bg-secondary-50 p-[24px]">
        <h4 className="headingSM mb-4">{prosTitle}</h4>
        <ul className="pl-0">{pros?.map((item) => renderListItem(item, "pros"))}</ul>
      </div>

      <div className="cons p-[24px]">
        <h4 className="headingSM mb-4">{consTitle}</h4>
        <ul className="pl-0">{cons?.map((item) => renderListItem(item, "cons"))}</ul>
      </div>
    </div>
  );
}

const fromStory = (items?: ListItemBlok[]) =>
  items?.map((entry) => ({ key: entry._uid, item: entry.item }));

/** Storyblok prosconsBlok. */
function ProsCons({ blok }: { blok: ProsConsBlok }) {
  return (
    <ProsConsView
      prosTitle={blok.prosTitle}
      consTitle={blok.consTitle}
      pros={fromStory(blok.pros)}
      cons={fromStory(blok.cons)}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}

/** Storyblok listItem rendered on its own (registered in lib/storyblok as `listItem`). */
const renderStoryListItem = (blok: ListItemBlok, type: "pros" | "cons" = "pros") =>
  renderListItem({ key: blok._uid, item: blok.item }, type);

export const components = {
  prosconsBlok: ProsCons,
  listItem: renderStoryListItem,
};

export default ProsCons;
