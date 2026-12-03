import { breadcrumbPosition } from "@/types/select";

export interface AboutBlok {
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
  heroSection?: Array<{
    _uid: string;
    [key: string]: unknown;
  }>;
  sectionsWrapper?: Array<{
    _uid: string;
    component: string;
  }>;
  sections?: Array<{
    _uid: string;
    component: string;
  }>;
  first_published_at?: string;
  published_at?: string | null;
  uuid?: string;
  component?: string;
}
