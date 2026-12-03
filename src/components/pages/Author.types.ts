export interface AuthorBlok {
  _uid: string;
  component: "author";
  profileImage?: {
    filename: string;
    alt?: string;
  };
  shortBio: any;
  fullBio: any;
  // Injected fields from page.tsx or resolver
  _name?: string;
  name?: string;
  fullSlug?: string;
  expertise?: any;
  relatedArticleLayout?: "list" | "grid";
  [key: string]: any;
}

export interface AuthorStory {
  name: string;
  uuid: string;
  content: AuthorBlok;
  full_slug: string;
}
