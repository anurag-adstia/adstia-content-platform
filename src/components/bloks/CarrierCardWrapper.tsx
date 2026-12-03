import { storyblokEditable, StoryblokServerComponent } from "@storyblok/react/rsc";
import { Suspense } from "react";

interface CarrierCardWrapperProps {
  blok: {
    carrierCard: any[]; // The array from Storyblok
    _uid: string;
    component: string;
    [key: string]: any;
  };
}

const CarrierCardWrapper = ({ blok, productType, isCarrierPage }: CarrierCardWrapperProps & { productType?: string; isCarrierPage?: boolean }) => {
  return (
    <div {...storyblokEditable(blok)} className="contentMain">
      {blok.headline && <h2>{blok.headline}</h2>}
      {blok.description && <p>{blok.description}</p>}

      {/* The Grid Layout */}
      <div className="mb-4 grid grid-cols-1">
        {blok.carrierCard?.map((nestedBlok) => (
          <Suspense
            key={nestedBlok._uid}
            fallback={
              <div className="bg-neutrals-50 border-neutrals-100 h-64 animate-pulse rounded-4xl border p-4" />
            }
          >
            <StoryblokServerComponent blok={nestedBlok} productType={productType} isCarrierPage={isCarrierPage} />
          </Suspense>
        ))}
      </div>
    </div>
  );
};

export default CarrierCardWrapper;
