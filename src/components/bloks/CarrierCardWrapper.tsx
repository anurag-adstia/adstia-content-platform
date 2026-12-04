import { storyblokEditable, StoryblokServerComponent } from "@storyblok/react/rsc";

import CarrierCardWrapperView from "./CarrierCardWrapperView";

interface CarrierCardWrapperProps {
  blok: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
    carrierCard: any[];
    _uid: string;
    component: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok JSON
    [key: string]: any;
  };
  productType?: string;
  isCarrierPage?: boolean;
}

/** Storyblok carrierCardWrapper → CarrierCardWrapperView. */
const CarrierCardWrapper = ({ blok, productType, isCarrierPage }: CarrierCardWrapperProps) => (
  <CarrierCardWrapperView
    editable={storyblokEditable(blok) as Record<string, string>}
    headline={blok.headline}
    description={blok.description}
    cards={(blok.carrierCard ?? []).map((nestedBlok) => ({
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

export default CarrierCardWrapper;
