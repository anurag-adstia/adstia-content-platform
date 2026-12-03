import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

interface QuickFactsBlok extends SbBlokData {
  _uid: string;
  component: "quickFacts";
  title?: string;
  ariaLabel?: string;
  items?: any;
}

export default function QuickFacts({ blok }: { blok: QuickFactsBlok }) {
  const editable = storyblokEditable(blok);
  return (
    <div
      {...editable}
      id={blok.anchor?.toString() || undefined}
      {...(blok.ariaLabel ? { "aria-label": blok.ariaLabel } : {})}
      className={`quickFacts bg-primary-50 border-primary-200 flex flex-col gap-4 rounded-2xl border p-[24px]`}
    >
      {blok.title && <h4 className="text-primary-400 mb-0 uppercase">{blok.title}</h4>}
      {blok.items && <RichTextRenderer content={blok.items} />}
    </div>
  );
}
