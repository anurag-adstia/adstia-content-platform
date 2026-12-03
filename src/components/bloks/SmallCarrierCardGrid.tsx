import { storyblokEditable, StoryblokServerComponent } from "@storyblok/react/rsc";
import { Suspense } from "react";

interface SmallCarrierCardGridProps {
  blok: {
    smallCarrierCard: any[];
    _uid: string;
    component: string;
    [key: string]: any;
  };
}

const SmallCarrierCardGrid = ({
  blok,
  productType,
  isCarrierPage,
}: SmallCarrierCardGridProps & { productType?: string; isCarrierPage?: boolean }) => {
  return (
    <div {...storyblokEditable(blok)} className="carrierCardGrid">
      {blok.smallCarrierCard?.map((nestedBlok) => (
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
  );
};

export default SmallCarrierCardGrid;
