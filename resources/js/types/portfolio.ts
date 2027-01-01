export type ProjectImage = {
    id: number;
    url: string;
    caption: string | null;
    is_cover: boolean;
    sort_order: number;
};

export type PortfolioProject = {
    id: number;
    title: string;
    slug: string;
    summary: string;
    description: string;
    database_engine: string;
    tech_stack: string[];
    github_url: string;
    demo_url: string | null;
    status_label: string;
    is_featured: boolean;
    is_published: boolean;
    sort_order: number;
    views_count: number;
    images_count?: number;
    images: ProjectImage[];
};

export type PortfolioProfile = {
    avatar: string | null;
    hasCv: boolean;
};
