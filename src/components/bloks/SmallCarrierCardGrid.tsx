import { storyblokEditable, StoryblokServerComponent } from "@storyblok/react/rsc";

import SmallCarrierCardGridView from "./SmallCarrierCardGridView";

interface SmallCarrierCardGridProps {
  blok: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
    smallCarrierCard: any[];
    _uid: string;
    component: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
    [key: string]: any;
  };
  productType?: string;
  isCarrierPage?: boolean;
}

/** Storyblok smallCarrierCardGrid → SmallCarrierCardGridView. */
const SmallCarrierCardGrid = ({ blok, productType, isCarrierPage }: SmallCarrierCardGridProps) => (
  <SmallCarrierCardGridView
    editable={storyblokEditable(blok) as Record<string, string>}
    cards={(blok.smallCarrierCard ?? []).map((nestedBlok) => ({
      key: nestedBlok._uid,
      node: (
        <StoryblokServerComponent
          blok={nestedBlok}
          productType={productType}
          isCarrierPage={isCarrierPage}
        />
      ),
    }))}
  />
);

export default SmallCarrierCardGrid;
