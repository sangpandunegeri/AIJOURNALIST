import type { Article, NewArticleData, RewriteArticleData } from '../types';

const STORAGE_KEY = 'aijournalist_articles';

const extractTitleFromHtml = (html: string): string => {
    try {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        const h1 = tempDiv.querySelector('h1');
        return h1?.textContent?.trim() || 'Proyek Tanpa Judul';
    } catch (e) {
        console.error("Could not parse title from HTML", e);
        return 'Proyek Tanpa Judul';
    }
};

export const getArticles = (): Article[] => {
    try {
        const storedArticles = localStorage.getItem(STORAGE_KEY);
        if (!storedArticles) return [];
        const articles: Article[] = JSON.parse(storedArticles);
        // Sort by most recently modified
        return articles.sort((a, b) => b.modifiedAt - a.modifiedAt);
    } catch (e) {
        console.error("Failed to get articles from localStorage", e);
        return [];
    }
};

type ArticlePayload = {
    id?: string;
    content: string;
    type: 'new' | 'rewrite';
    inputs: NewArticleData | RewriteArticleData;
};


export const saveArticle = (articleData: ArticlePayload): Article => {
    const articles = getArticles();
    const now = Date.now();
    const title = extractTitleFromHtml(articleData.content) || (articleData.type === 'new' ? 'Draf Baru Tanpa Judul' : 'Tulis Ulang Tanpa Judul');

    // Check if it's an update
    if (articleData.id) {
        const existingIndex = articles.findIndex(a => a.id === articleData.id);
        if (existingIndex > -1) {
            const updatedArticle: Article = {
                ...articles[existingIndex],
                content: articleData.content,
                inputs: articleData.inputs,
                title,
                modifiedAt: now,
            };
            // Remove old and prepend updated to move it to the top
            const filteredArticles = articles.filter(a => a.id !== articleData.id);
            const newArticlesList = [updatedArticle, ...filteredArticles];
            localStorage.setItem(STORAGE_KEY, JSON.stringify(newArticlesList));
            return updatedArticle;
        }
    }

    // It's a new article
    const newArticle: Article = {
        id: now.toString(), // Always generate new ID for new articles
        modifiedAt: now,
        title,
        content: articleData.content,
        type: articleData.type,
        inputs: articleData.inputs,
    };
    
    const newArticlesList = [newArticle, ...articles];
    
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newArticlesList));
        return newArticle;
    } catch (e) {
        console.error("Failed to save article to localStorage", e);
        if (e instanceof DOMException && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
            if (newArticlesList.length > 1) {
                // Try to save by removing the oldest article
                const articlesToSave = newArticlesList.slice(0, -1);
                localStorage.setItem(STORAGE_KEY, JSON.stringify(articlesToSave));
                return newArticle;
            }
        }
        throw e;
    }
};


export const deleteArticle = (id: string): void => {
    const articles = getArticles();
    const updatedArticles = articles.filter(article => article.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedArticles));
};