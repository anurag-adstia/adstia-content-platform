export interface LegalPageBlok {
    title?: string;
    subtitle?: string;
    effectiveDate?: string;
    content?: any; // Storyblok Rich Text
    metaTitle?: string;
    metaDescription?: string;
    preventIndex?: boolean;
    first_published_at?: string;
    published_at?: string | null;
    updated_at?: string;
    uuid?: string;
    component?: string;
}
