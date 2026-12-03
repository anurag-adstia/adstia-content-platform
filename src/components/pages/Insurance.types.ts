import { productType, breadcrumbPosition, relatedCardLayout, relatedMode } from "@/types/select";
import { AuthorStory } from "./Author.types";

export interface InsuranceBlok {
  productType?: productType;
  disableLastUpdated?: boolean;
  breadcrumbs?: Array<{
    _uid: string;
    component: "breadcrumbs";
    position?: breadcrumbPosition;
    disabled?: boolean;
    items?: Array<{
      _uid: string;
      component: "breadcrumb_item";
      label: string;
      link?: {
        cached_url?: string;
        linktype?: "story" | "url";
      };
    }>;
  }>;
  seoImage?: {
    filename: string;
    alt?: string;
  };
  metaTitle?: string;
  metaDescription?: string;
  preventIndex?: boolean;
  author?: string[] | AuthorStory[];
  editor?: string[] | AuthorStory[];
  reviewer?: string[] | AuthorStory[];
  dataReviewer?: string[] | AuthorStory[];
  reference?: string[];
  showLastUpdatedBelowHero?: boolean;
  lastEditorialUpdate?: string;
  heroSection?: Array<{
    _uid: string;
    [key: string]: unknown;
  }>;
  pageSection?: Array<{
    _uid: string;
    component: string;
  }>;
  contentSections?: Array<{
    _uid: string;
    component: string;
    anchor?: string;
    includeTableContent?: boolean;
    content?: any;
    contentSection?: Array<{
      _uid: string;
      component: string;
      anchor?: string;
      includeTableContent?: boolean;
      content?: any;
    }>;
  }>;
  relatedCardLayout?: relatedCardLayout;
  relatedMode?: relatedMode;
  first_published_at?: string;
  published_at?: string | null;
  vertical?: string;
  uuid?: string;
  component?: string;
  stateList?: string;
  statePage?: string | boolean;
}

export interface StoryMeta {
  name: string;
  created_at: string;
  published_at: string | null;
  id: number;
  uuid: string;
  slug: string;
  full_slug: string;
  first_published_at: string;
  last_published_at: string;
}

export interface StoryResponse<T> {
  story: {
    content: T;
  } & StoryMeta;
}
