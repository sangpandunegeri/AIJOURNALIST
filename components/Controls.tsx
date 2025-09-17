import React from 'react';
import type { Page, Article } from '../types';
import { PlusCircleIcon } from './icons/PlusCircleIcon';
import { RecycleIcon } from './icons/RecycleIcon';
import { TrashIcon } from './icons/TrashIcon';

interface HomePageProps {
    setPage: (page: Page) => void;
    articles: Article[];
    deleteArticle: (id: string) => void;
    editArticle: (id: string) => void;
}

const ActionButton: React.FC<{ onClick: () => void; icon: React.ReactNode; title: string; description: string }> = ({ onClick, icon, title, description }) => (
    <button
        onClick={onClick}
        className="flex items-center w-full p-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm hover:shadow-md border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 transform hover:-translate-y-0.5 transition-all duration-300"
    >
        <div className="flex-shrink-0 mr-4 text-primary dark:text-slate-200">
            {icon}
        </div>
        <div className="text-left">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">{title}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
        </div>
    </button>
);

export const HomePage: React.FC<HomePageProps> = ({ setPage, articles, deleteArticle, editArticle }) => {

    const formatDate = (timestamp: number) => {
        return new Date(timestamp).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const handleDeleteClick = (e: React.MouseEvent, id: string) => {
        e.stopPropagation(); // Prevent the card's onClick from firing
        deleteArticle(id);
    };

    return (
        <div>
            <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto mb-12">
                <ActionButton
                    onClick={() => setPage('new')}
                    icon={<PlusCircleIcon className="h-10 w-10" />}
                    title="Tulis Artikel Baru"
                    description="Buat draf dari awal dengan verifikasi fakta."
                />
                <ActionButton
                    onClick={() => setPage('rewrite')}
                    icon={<RecycleIcon className="h-10 w-10 text-accent-teal" />}
                    title="Tulis Ulang Artikel"
                    description="Tulis ulang & optimalkan artikel yang ada."
                />
            </div>

            <div className="max-w-4xl mx-auto">
                <h2 className="text-2xl font-bold mb-4 text-slate-800 dark:text-slate-200">Proyek Terbaru</h2>
                {articles.length > 0 ? (
                    <div className="space-y-3">
                        {articles.map(article => (
                            <button 
                                key={article.id}
                                onClick={() => editArticle(article.id)}
                                className="w-full text-left bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 flex justify-between items-center hover:border-slate-300 dark:hover:border-slate-600 transform hover:-translate-y-0.5 transition-all duration-200"
                            >
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{article.title}</p>
                                    <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mt-1">
                                        <span className={`px-2 py-0.5 rounded-full text-xs ${article.type === 'new' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300' : 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-300'}`}>
                                            {article.type === 'new' ? 'Draf Baru' : 'Tulis Ulang'}
                                        </span>
                                        <span>&middot;</span>
                                        <p>Disimpan: {formatDate(article.modifiedAt)}</p>
                                    </div>
                                </div>
                                <button 
                                    onClick={(e) => handleDeleteClick(e, article.id)}
                                    className="ml-4 p-2 rounded-md text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 transition"
                                    aria-label={`Hapus ${article.title}`}
                                >
                                    <TrashIcon className="w-5 h-5" />
                                </button>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-lg border border-dashed border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-semibold text-slate-700 dark:text-slate-300">Anda Belum Memiliki Proyek</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">
                            Mulai dengan "Tulis Artikel Baru" atau "Tulis Ulang Artikel" untuk melihat proyek Anda di sini.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};