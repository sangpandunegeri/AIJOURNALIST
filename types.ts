
export type Page = 'home' | 'new' | 'rewrite';
export type Theme = 'light' | 'dark';

export type WritingStyle = 'Netral dan Informatif' | 'Santai dan Menarik (Blog)' | 'Kritis dan Mendalam' | 'Persuasif (Marketing)' | 'Akademis Formal' | 'Berita Ringan (Light News)';

export interface Notification {
    message: string;
    type: 'info' | 'success' | 'error';
}

// Data structures for inputs
export interface NewArticleData {
    facts: Omit<FactExtractionResult, 'narasumber_list'>;
    sources: Narasumber[];
    style: WritingStyle;
}

export interface RewriteArticleData {
    originalText: string;
    analysisResult: RewriteAnalysisResult | null;
    facts: Omit<FactExtractionResult, 'narasumber_list'>;
    sources: Narasumber[];
    style: WritingStyle;
}


export interface Article {
    id: string;
    title: string;
    type: 'new' | 'rewrite';
    modifiedAt: number;
    content: string; // The generated HTML
    inputs: NewArticleData | RewriteArticleData; // All the data needed to reload the editor
}

export interface Narasumber {
    nama: string;
    gelar: string;
    jabatan: string;
    dialog: string;
}

export interface FactExtractionResult {
    who: string;
    what: string;
    when: string;
    where: string;
    why: string;
    how: string;
    narasumber_list: Narasumber[];
}

export interface RewriteAnalysisResult {
    kata_kunci_utama: string;
    rekomendasi_seo: string[];
}

export interface GenerateDraftOptions {
    style: WritingStyle;
    sourceText?: string;
    facts?: Omit<FactExtractionResult, 'narasumber_list'>;
    sources?: Narasumber[];
}

export interface GenerateRewriteOptions {
    style: WritingStyle;
    originalText: string;
    seoData: RewriteAnalysisResult;
    facts?: Omit<FactExtractionResult, 'narasumber_list'>;
    sources?: Narasumber[];
}

export interface MetaTagsResult {
    meta_title: string;
    meta_description: string;
}

export interface HumanizationVariation {
    style_name: string;
    content: string;
}