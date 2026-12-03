import { StoryblokLink } from "./storyblok";

export interface LinkItem {
  _uid: string;
  label: string;
  link: StoryblokLink;
}

export interface LinkGroup {
  _uid: string;
  title: string;
  links: LinkItem[];
}

export interface MegaMenuPromo {
  _uid: string;
  title?: string;
  description?: string;
  ctaText?: string;
  ctaLink?: StoryblokLink;
  image?: {
    filename: string;
    alt?: string;
  };
}

export interface MegaMenuColumn {
  _uid: string;
  heading?: string;
  links?: LinkItem[];
}

export interface MegaMenuItem {
  _uid: string;
  promo?: MegaMenuPromo[];
  Columns?: MegaMenuColumn[];
}

export interface NavItem {
  _uid: string;
  label: string;
  link: StoryblokLink;
  megaMenu?: MegaMenuItem[];
}

export interface MainMenuContent {
  logo?: {
    filename: string;
    alt?: string;
  };
  nav_items?: NavItem[];
  phone_number?: string;
  cta_button_text?: string;
  cta_button_link?: StoryblokLink;
}

export interface FooterBlock {
  _uid: string;
  logo?: {
    filename: string;
    alt?: string;
  };
  footerLegalMenu?: LinkItem[];
  footerDisclaimer?: any;
  footerItemBlocks?: MegaMenuColumn[];
}

export interface MainFooterContent {
  [key: string]: any;
}

export interface SiteNavigationData {
  content: {
    logo?: {
      filename: string;
      alt?: string;
    };
    mainMenu: NavItem[];
    mainFooter: FooterBlock[];
  };
}
