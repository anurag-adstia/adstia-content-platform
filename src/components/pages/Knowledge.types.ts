import { breadcrumbPosition } from "@/types/select";

export interface ArchiveArticle {
  uuid: string;
  fullSlug: string;
  title: string;
  excerpt?: string;
  lastUpdated?: string;
  seoImage?: {
    filename: string;
    alt?: string;
  };
}

export interface KnowledgeBlok {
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
  articleListing?: ListArticleBlok[];
  first_published_at?: string;
  published_at?: string | null;
  uuid?: string;
  component?: string;
}

export interface ListArticleBlok extends SbBlokData {
  tag: string;
  title: string;
  layout: "featured" | "grid" | "list";
}

export interface SbBlokData {
  _uid: string;
  component: string;
  [key: string]: any;
}

export interface StoryResponse<T> {
  story: {
    content: T;
  };
}
