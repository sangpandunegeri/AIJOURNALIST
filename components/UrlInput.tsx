import React, { useState } from 'react';
import { fetchArticleContentFromURL } from '../services/scrapingService';
import { LinkIcon } from './icons/LinkIcon';

interface UrlInputProps {
    onContentFetched: (content: string) => void;
    showNotification: (message: string, type?: 'info' | 'success' | 'error') => void;
}

const LoadingSpinner = () => <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>;

export const UrlInput: React.FC<UrlInputProps> = ({ onContentFetched, showNotification }) => {
    const [url, setUrl] = useState('');
    const [isFetching, setIsFetching] = useState(false);

    const handleFetch = async () => {
        if (!url.trim() || !url.startsWith('http')) {
            showNotification('Masukkan URL yang valid.', 'error');
            return;
        }
        setIsFetching(true);
        try {
            const content = await fetchArticleContentFromURL(url);
            onContentFetched(content);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Terjadi kesalahan tidak dikenal.";
            showNotification(errorMessage, 'error');
        } finally {
            setIsFetching(false);
        }
    };

    return (
        <div className="space-y-2">
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Ambil Konten dari Link</label>
            <div className="flex items-center gap-2">
                <div className="relative w-full">
                   <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                       <LinkIcon className="h-5 w-5 text-slate-400 dark:text-slate-500" />
                   </span>
                   <input
                       type="url"
                       value={url}
                       onChange={(e) => setUrl(e.target.value)}
                       placeholder="https://contoh.com/berita-terkini"
                       className="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 py-2 pl-10 pr-4 transition focus:border-accent-yellow focus:ring-accent-yellow"
                   />
                </div>
                <button
                    onClick={handleFetch}
                    disabled={isFetching}
                    className="btn btn-primary bg-primary hover:bg-slate-700 dark:bg-slate-200 dark:hover:bg-slate-300 dark:text-slate-800 text-white font-bold py-2 px-4 rounded-md flex justify-center items-center min-w-[100px] transition-colors"
                >
                    {isFetching ? <LoadingSpinner /> : 'Ambil'}
                </button>
            </div>
             <p className="text-xs text-slate-500 dark:text-slate-400">
                Fitur ini mungkin tidak berfungsi pada beberapa situs karena batasan teknis. Jika gagal, coba salin-tempel manual.
            </p>
        </div>
    );
};