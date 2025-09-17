import React, { useState, useEffect } from 'react';
import type { Page, Notification, WritingStyle, Narasumber, FactExtractionResult, MetaTagsResult, HumanizationVariation, Article, NewArticleData } from '../types';
import { ContentEditor } from './Editor';
import { generateDraft, humanizeArticle, generateMetaTags } from '../services/geminiService';
import { SparklesIcon } from './icons/SparklesIcon';
import { CopyIcon } from './icons/CopyIcon';
import { LoadingState } from './LoadingState';
import { PlusIcon } from './icons/PlusIcon';
import { TrashIcon } from './icons/TrashIcon';
import { TagIcon } from './icons/TagIcon';
import { downloadFile, htmlToText } from '../utils';
import { DownloadIcon } from './icons/DownloadIcon';

interface NewArticlePageProps {
    setPage: (page: Page) => void;
    showNotification: (message: string, type?: Notification['type']) => void;
    saveArticle: (articleData: { id?: string; content: string; type: 'new', inputs: NewArticleData }) => Article;
    articleToEdit?: Article | null;
}

const FormInput: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label: string }> = ({ label, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
        <input type="text" {...props} className="form-input mt-1 w-full p-2 border border-slate-300 dark:border-slate-600 rounded-md transition focus:border-accent-yellow focus:ring-accent-yellow bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200" />
    </div>
);

const FormTextarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }> = ({ label, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
        <textarea {...props} rows={2} className="form-input mt-1 w-full p-2 border border-slate-300 dark:border-slate-600 rounded-md transition focus:border-accent-yellow focus:ring-accent-yellow bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200" />
    </div>
);

const LoadingSpinner = () => <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>;
const LoadingSpinnerDark = () => <div className="w-5 h-5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>;

export const NewArticlePage: React.FC<NewArticlePageProps> = ({ setPage, showNotification, saveArticle, articleToEdit }) => {
    const [facts, setFacts] = useState<Omit<FactExtractionResult, 'narasumber_list'>>({ who: '', what: '', when: '', where: '', why: '', how: '' });
    const [sources, setSources] = useState<Narasumber[]>([{ nama: '', gelar: '', jabatan: '', dialog: '' }]);
    const [style, setStyle] = useState<WritingStyle>('Netral dan Informatif');
    const [generatedHtml, setGeneratedHtml] = useState('');
    const [currentArticleId, setCurrentArticleId] = useState<string | null>(null);
    
    const [isGenerating, setIsGenerating] = useState(false);
    const [isHumanizing, setIsHumanizing] = useState(false);
    
    const [metaTags, setMetaTags] = useState<MetaTagsResult | null>(null);
    const [isGeneratingMeta, setIsGeneratingMeta] = useState(false);
    const [humanizationVariations, setHumanizationVariations] = useState<HumanizationVariation[] | null>(null);
    const [activeVariationIndex, setActiveVariationIndex] = useState(0);

    useEffect(() => {
        if (articleToEdit && articleToEdit.type === 'new') {
            const inputs = articleToEdit.inputs as NewArticleData;
            setFacts(inputs.facts);
            setSources(inputs.sources.length > 0 ? inputs.sources : [{ nama: '', gelar: '', jabatan: '', dialog: '' }]);
            setStyle(inputs.style);
            setGeneratedHtml(articleToEdit.content);
            setCurrentArticleId(articleToEdit.id);
        }
    }, [articleToEdit]);

    const handleFactChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFacts(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSourceChange = (index: number, e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const newSources = [...sources];
        newSources[index] = { ...newSources[index], [e.target.name]: e.target.value };
        setSources(newSources);
    };
    
    const handleAddSource = () => {
        setSources(prev => [...prev, { nama: '', gelar: '', jabatan: '', dialog: '' }]);
    };

    const handleDeleteSource = (index: number) => {
        if (sources.length <= 1) return;
        if (window.confirm('Apakah Anda yakin ingin menghapus narasumber ini?')) {
            setSources(prev => prev.filter((_, i) => i !== index));
        }
    };
    
    const handleGenerate = async () => {
        const hasFacts = Object.values(facts).some(f => f?.trim());
        const hasSources = sources.some(s => s.nama && s.dialog);
        if (!hasFacts && !hasSources) {
            showNotification("Harap isi setidaknya satu detail 5W+1H atau satu narasumber.", 'error');
            return;
        }

        setIsGenerating(true);
        setGeneratedHtml('');
        setMetaTags(null);
        setHumanizationVariations(null);
        try {
            const result = await generateDraft({
                style,
                facts,
                sources: sources.filter(s => s.nama && s.dialog),
            });
            setGeneratedHtml(result);
            const savedArticle = saveArticle({
                id: currentArticleId ?? undefined,
                content: result,
                type: 'new',
                inputs: { facts, sources, style }
            });
            setCurrentArticleId(savedArticle.id);
            showNotification("Draf berhasil dibuat dan disimpan!", 'success');
        } catch (e) {
            console.error(e);
            const errorMessage = e instanceof Error ? e.message : "Gagal membuat draf.";
            showNotification(errorMessage, 'error');
            setGeneratedHtml('');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleHumanize = async () => {
        if (!generatedHtml.trim()) {
            showNotification("Generate draf terlebih dahulu.", 'error');
            return;
        }
        setIsHumanizing(true);
        setHumanizationVariations(null);
        try {
            const result = await humanizeArticle(generatedHtml);
            if (result && result.length > 0) {
                setHumanizationVariations(result);
                setActiveVariationIndex(0);
            } else {
                showNotification("Gagal menghasilkan variasi humanisasi.", 'error');
            }
        } catch (e) {
            console.error(e);
            showNotification("Gagal menyempurnakan artikel.", 'error');
        } finally {
            setIsHumanizing(false);
        }
    };

    const handleGenerateMetaTags = async () => {
        if (!generatedHtml.trim()) {
            showNotification("Generate artikel terlebih dahulu.", 'error');
            return;
        }
        setIsGeneratingMeta(true);
        try {
            const result = await generateMetaTags(generatedHtml);
            setMetaTags(result);
            showNotification("Meta tags berhasil dibuat!", 'success');
        } catch (e) {
            console.error(e);
            showNotification("Gagal membuat meta tags.", 'error');
        } finally {
            setIsGeneratingMeta(false);
        }
    };
    
    const handleSelectVariation = (content: string) => {
        setGeneratedHtml(content);
        setHumanizationVariations(null);
        const savedArticle = saveArticle({
            id: currentArticleId ?? undefined,
            content,
            type: 'new',
            inputs: { facts, sources, style }
        });
        setCurrentArticleId(savedArticle.id);
        showNotification("Versi artikel telah diterapkan dan disimpan!", 'success');
    };
    
    const handleCopy = () => {
        if (!generatedHtml) return;
        navigator.clipboard.writeText(htmlToText(generatedHtml));
        showNotification("Artikel berhasil disalin sebagai teks!", 'success');
    };

    const handleExport = (format: 'txt' | 'html') => {
        if (!generatedHtml) {
            showNotification("Generate artikel terlebih dahulu.", 'error');
            return;
        }

        const titleElement = document.createElement('div');
        titleElement.innerHTML = generatedHtml;
        const h1 = titleElement.querySelector('h1');
        const safeTitle = h1 ? h1.textContent?.replace(/[^a-z0-9]/gi, '_').toLowerCase().substring(0, 30) : 'artikel_baru';
        
        if (format === 'txt') {
            const textContent = htmlToText(generatedHtml);
            downloadFile(textContent, `${safeTitle}.txt`, 'text/plain;charset=utf-8;');
        } else {
            downloadFile(generatedHtml, `${safeTitle}.html`, 'text/html;charset=utf-8;');
        }
        showNotification(`Artikel diekspor sebagai .${format}`, 'success');
    };

    return (
        <div>
            {humanizationVariations && (
                <div className="fixed inset-0 bg-black/60 dark:bg-black/80 z-40 flex items-center justify-center p-4" aria-modal="true" role="dialog">
                    <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-4xl h-[90vh] flex flex-col">
                        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center flex-shrink-0">
                            <h3 className="text-xl font-bold">Pilih Variasi Humanisasi</h3>
                            <button onClick={() => setHumanizationVariations(null)} className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-2xl" aria-label="Tutup">&times;</button>
                        </div>
                        <div className="flex-grow flex flex-col md:flex-row overflow-hidden">
                            <div className="w-full md:w-1/3 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-700 p-4 space-y-2 overflow-y-auto flex-shrink-0">
                                {humanizationVariations.map((v, index) => (
                                    <button 
                                        key={index} 
                                        onClick={() => setActiveVariationIndex(index)}
                                        className={`w-full text-left p-3 rounded-md transition ${activeVariationIndex === index ? 'bg-primary dark:bg-slate-200 text-white dark:text-slate-800 shadow-sm' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                                    >
                                        <span className="font-bold">{`Variasi ${index + 1}:`}</span> {v.style_name}
                                    </button>
                                ))}
                            </div>
                            <div className="w-full md:w-2/3 p-6 overflow-y-auto article-preview prose dark:prose-invert max-w-none">
                                <div dangerouslySetInnerHTML={{ __html: humanizationVariations[activeVariationIndex]?.content || '' }}></div>
                            </div>
                        </div>
                         <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex justify-end gap-3 flex-shrink-0">
                            <button onClick={() => setHumanizationVariations(null)} className="btn bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600 py-2 px-4 rounded-md">Batal</button>
                            <button onClick={() => handleSelectVariation(humanizationVariations[activeVariationIndex].content)} className="btn bg-primary hover:bg-slate-700 dark:bg-slate-200 dark:text-slate-800 dark:hover:bg-slate-300 text-white font-bold py-2 px-4 rounded-md">
                                Gunakan Versi Ini
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <button onClick={() => setPage('home')} className="btn btn-secondary mb-6 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600 py-2 px-4 rounded-md">
                &larr; Kembali ke Dashboard
            </button>
            <div className="grid lg:grid-cols-3 gap-8">
                {/* Left Side: Forms */}
                <div className="lg:col-span-2 space-y-8">
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
                        <h3 className="text-lg font-bold mb-4">Langkah 1: Masukkan Detail Artikel</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">Berikan informasi 5W+1H dan kutipan narasumber untuk menghasilkan draf artikel yang akurat.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           <FormInput label="Who (Siapa)" name="who" value={facts.who} onChange={handleFactChange} />
                           <FormInput label="What (Apa)" name="what" value={facts.what} onChange={handleFactChange} />
                           <FormInput label="When (Kapan)" name="when" value={facts.when} onChange={handleFactChange} />
                           <FormInput label="Where (Di mana)" name="where" value={facts.where} onChange={handleFactChange} />
                           <div className="md:col-span-2"><FormTextarea label="Why (Mengapa)" name="why" value={facts.why} onChange={handleFactChange} /></div>
                           <div className="md:col-span-2"><FormTextarea label="How (Bagaimana)" name="how" value={facts.how} onChange={handleFactChange} /></div>
                        </div>
                        <hr className="my-6 border-slate-200 dark:border-slate-700" />
                        {sources.map((source, index) => (
                           <div key={index} className="border-b border-slate-200 dark:border-slate-700 pb-6 mb-6 last:border-b-0 last:pb-0 last:mb-0">
                                <div className="flex justify-between items-center mb-2">
                                    <h4 className="font-semibold">Informasi Narasumber {index + 1}</h4>
                                    {sources.length > 1 && (
                                        <button 
                                            onClick={() => handleDeleteSource(index)} 
                                            className="text-accent-pink hover:text-accent-pink/80 p-1 rounded-md transition"
                                            aria-label={`Hapus Narasumber ${index + 1}`}
                                        >
                                            <TrashIcon className="w-5 h-5" />
                                        </button>
                                    )}
                               </div>
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                   <FormInput label="Nama Narasumber" name="nama" value={source.nama} onChange={(e) => handleSourceChange(index, e)} />
                                   <FormInput label="Gelar (Opsional)" name="gelar" value={source.gelar} onChange={(e) => handleSourceChange(index, e)} />
                                   <div className="md:col-span-2"><FormInput label="Pekerjaan / Jabatan" name="jabatan" value={source.jabatan} onChange={(e) => handleSourceChange(index, e)} /></div>
                                   <div className="md:col-span-2"><FormTextarea label="Dialog Wawancara" name="dialog" value={source.dialog} onChange={(e) => handleSourceChange(index, e)} /></div>
                               </div>
                           </div>
                        ))}
                        <button onClick={handleAddSource} className="btn w-full mt-4 bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 font-bold py-2 px-4 rounded-md flex justify-center items-center gap-2">
                            <PlusIcon className="w-5 h-5"/> Tambah Narasumber
                        </button>
                    </div>

                    {(isGenerating || isHumanizing) ? (
                        <LoadingState message={isGenerating ? "AI sedang menulis draf awal..." : "AI sedang menyempurnakan artikel..."} />
                    ) : (
                        generatedHtml ? <ContentEditor html={generatedHtml} setHtml={setGeneratedHtml} placeholder="Artikel yang digenerate akan muncul di sini..." /> : null
                    )}
                </div>

                {/* Right Side: Controls */}
                <div className="lg:col-span-1">
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm sticky top-24 border border-slate-200 dark:border-slate-700">
                        <h3 className="text-lg font-bold mb-4">Langkah 2: Generate Artikel</h3>
                        <div className="space-y-3">
                            <div>
                                <label htmlFor="styleSelect" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Gaya Penulisan</label>
                                <select id="styleSelect" value={style} onChange={e => setStyle(e.target.value as WritingStyle)} className="w-full mt-1 p-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200">
                                    <option>Netral dan Informatif</option>
                                    <option>Santai dan Menarik (Blog)</option>
                                    <option>Kritis dan Mendalam</option>
                                    <option>Persuasif (Marketing)</option>
                                    <option>Akademis Formal</option>
                                    <option>Berita Ringan (Light News)</option>
                                </select>
                            </div>
                            <button onClick={handleGenerate} disabled={isGenerating} className="btn btn-primary w-full bg-primary hover:bg-slate-700 dark:bg-slate-200 dark:hover:bg-slate-300 dark:text-slate-800 text-white font-bold py-2 px-4 rounded-md flex justify-center items-center gap-2 transition-colors">
                               {isGenerating ? <LoadingSpinner /> : <SparklesIcon className="w-5 h-5" />} Generate Draf Awal
                            </button>
                            <button onClick={handleHumanize} disabled={isHumanizing || !generatedHtml} className="btn btn-secondary w-full bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 font-bold py-2 px-4 rounded-md flex justify-center items-center gap-2 disabled:opacity-50 transition-colors">
                               {isHumanizing ? <LoadingSpinnerDark/> : 'Sempurnakan (Humanisasi)'}
                            </button>
                            <button onClick={handleGenerateMetaTags} disabled={isGeneratingMeta || !generatedHtml} className="btn btn-secondary w-full bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 font-bold py-2 px-4 rounded-md flex justify-center items-center gap-2 disabled:opacity-50 transition-colors">
                               {isGeneratingMeta ? <LoadingSpinnerDark/> : <TagIcon className="w-5 h-5"/>} Buat Meta Tags
                            </button>
                             <button onClick={handleCopy} disabled={!generatedHtml} className="btn btn-secondary w-full bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 font-bold py-2 px-4 rounded-md flex justify-center items-center gap-2 disabled:opacity-50 transition-colors">
                               <CopyIcon className="w-5 h-5"/> Salin Artikel
                            </button>
                            <div className="grid grid-cols-2 gap-2">
                                <button onClick={() => handleExport('txt')} disabled={!generatedHtml} className="btn btn-secondary w-full bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 font-bold py-2 px-4 rounded-md flex justify-center items-center gap-2 disabled:opacity-50 transition-colors">
                                    <DownloadIcon className="w-5 h-5"/> Ekspor .txt
                                </button>
                                <button onClick={() => handleExport('html')} disabled={!generatedHtml} className="btn btn-secondary w-full bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 font-bold py-2 px-4 rounded-md flex justify-center items-center gap-2 disabled:opacity-50 transition-colors">
                                    <DownloadIcon className="w-5 h-5"/> Ekspor .html
                                </button>
                            </div>
                        </div>
                        {metaTags && (
                            <div className="mt-6 border-t border-slate-200 dark:border-slate-700 pt-6 space-y-4">
                                <div>
                                    <label className="text-sm font-bold text-slate-700 dark:text-slate-200 flex justify-between items-center">
                                        <span>Meta Title</span>
                                        <span className={`text-xs ${metaTags.meta_title.length > 60 ? 'text-accent-pink' : 'text-slate-500 dark:text-slate-400'}`}>{metaTags.meta_title.length}/60</span>
                                    </label>
                                    <div className="relative mt-1">
                                        <textarea value={metaTags.meta_title} readOnly rows={2} className="w-full p-2 pr-8 border border-slate-200 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700 text-sm resize-none" />
                                         <button onClick={() => { navigator.clipboard.writeText(metaTags.meta_title); showNotification('Judul Meta disalin!', 'success'); }} className="absolute top-2 right-2 p-1 text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200" aria-label="Salin Judul Meta"><CopyIcon className="w-4 h-4"/></button>
                                    </div>
                                </div>
                                 <div>
                                    <label className="text-sm font-bold text-slate-700 dark:text-slate-200 flex justify-between items-center">
                                        <span>Meta Description</span>
                                         <span className={`text-xs ${metaTags.meta_description.length > 160 ? 'text-accent-pink' : 'text-slate-500 dark:text-slate-400'}`}>{metaTags.meta_description.length}/160</span>
                                    </label>
                                    <div className="relative mt-1">
                                        <textarea value={metaTags.meta_description} readOnly rows={4} className="w-full p-2 pr-8 border border-slate-200 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700 text-sm resize-none" />
                                        <button onClick={() => { navigator.clipboard.writeText(metaTags.meta_description); showNotification('Deskripsi Meta disalin!', 'success'); }} className="absolute top-2 right-2 p-1 text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200" aria-label="Salin Deskripsi Meta"><CopyIcon className="w-4 h-4"/></button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};