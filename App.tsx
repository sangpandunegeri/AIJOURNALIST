import React, { useState, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { HomePage } from './components/Controls';
import { NewArticlePage } from './components/ResultsPanel';
import { RewriteArticlePage } from './components/HeadlinesModal';
import { Notification } from './components/Notification';
import type { Page, Notification as NotificationType, Theme, Article, NewArticleData, RewriteArticleData } from './types';
import { getArticles, saveArticle, deleteArticle as removeArticle } from './services/articleService';

const App: React.FC = () => {
    const [page, setPage] = useState<Page>('home');
    const [notification, setNotification] = useState<NotificationType | null>(null);
    const [theme, setTheme] = useState<Theme>('light');
    const [articles, setArticles] = useState<Article[]>([]);
    const [editingArticle, setEditingArticle] = useState<Article | null>(null);


    useEffect(() => {
        // Load theme
        const savedTheme = localStorage.getItem('theme') as Theme | null;
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
        setTheme(initialTheme);

        // Load articles
        setArticles(getArticles());
    }, []);

    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
    };
    
    const refreshArticles = () => {
        setArticles(getArticles());
    };

    const handleSaveArticle = (articleData: { id?: string; content: string; type: 'new' | 'rewrite'; inputs: NewArticleData | RewriteArticleData }): Article => {
        const saved = saveArticle(articleData);
        refreshArticles();
        return saved;
    };

    const handleDeleteArticle = (id: string) => {
        if (window.confirm('Apakah Anda yakin ingin menghapus proyek ini?')) {
            removeArticle(id);
            refreshArticles();
            showNotification('Proyek berhasil dihapus.', 'success');
        }
    };

    const handleEditArticle = (id: string) => {
        const articleToEdit = articles.find(a => a.id === id);
        if (articleToEdit) {
            setEditingArticle(articleToEdit);
            navigateToPage(articleToEdit.type);
        } else {
            showNotification('Proyek tidak ditemukan.', 'error');
        }
    };

    const showNotification = useCallback((message: string, type: NotificationType['type'] = 'info') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 3000);
    }, []);
    
    const navigateToPage = (targetPage: Page) => {
        if (targetPage === 'home') {
            setEditingArticle(null); // Clear editing state when going home
        }
        setPage(targetPage);
        window.scrollTo(0, 0); // Scroll to top on page change
    };
    
    const renderPage = () => {
        switch (page) {
            case 'new':
                return <NewArticlePage setPage={navigateToPage} showNotification={showNotification} saveArticle={handleSaveArticle} articleToEdit={editingArticle} />;
            case 'rewrite':
                return <RewriteArticlePage setPage={navigateToPage} showNotification={showNotification} saveArticle={handleSaveArticle} articleToEdit={editingArticle} />;
            case 'home':
            default:
                return <HomePage setPage={navigateToPage} articles={articles} deleteArticle={handleDeleteArticle} editArticle={handleEditArticle} />;
        }
    };

    return (
        <div className="min-h-screen">
            <Header theme={theme} toggleTheme={toggleTheme} />
            <main className="container mx-auto p-4 sm:p-6 md:p-8">
                {renderPage()}
            </main>
            <footer className="fixed bottom-2 right-4 text-xs text-slate-500 dark:text-slate-400">
                AIJournalist &copy; 2025 | Sang Pandu Negeri
            </footer>
            {notification && <Notification message={notification.message} type={notification.type} />}
        </div>
    );
};

export default App;