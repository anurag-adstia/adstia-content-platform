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

function renderListItem(blok: ListItemBlok, type: "pros" | "cons" = "pros") {
  const isCons = type === "cons";

  return (
    <li key={blok._uid} className="flex items-start gap-3">
      {isCons ? <ConIcon /> : <ProIcon />}

      {/* Text */}
      <span className="text-sm leading-relaxed">{blok.item}</span>
    </li>
  );
}

function ProsCons({ blok }: { blok: ProsConsBlok }) {
  return (
    <div
      {...storyblokEditable(blok)}
      className="prosConsWrapper bg-neutrals-50 border-neutrals-200 grid rounded-[14px] border md:grid-cols-2"
    >
      <div className="pros bg-secondary-50 p-[24px]">
        <h4 className="headingSM mb-4">{blok.prosTitle}</h4>
        <ul className="pl-0">{blok.pros?.map((item) => renderListItem(item, "pros"))}</ul>
      </div>

      <div className="cons p-[24px]">
        <h4 className="headingSM mb-4">{blok.consTitle}</h4>
        <ul className="pl-0">{blok.cons?.map((item) => renderListItem(item, "cons"))}</ul>
      </div>
    </div>
  );
}

export const components = {
  prosconsBlok: ProsCons,
  listItem: renderListItem,
};

export default ProsCons;
