import React, { useRef, useEffect } from 'react';

interface ContentEditorProps {
    html: string;
    setHtml: (html: string) => void;
    className?: string;
    placeholder?: string;
}

export const ContentEditor: React.FC<ContentEditorProps> = ({ html, setHtml, className, placeholder }) => {
    const editorRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const editor = editorRef.current;
        if (editor && html !== editor.innerHTML) {
            editor.innerHTML = html;
        }
    }, [html]);

    const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
        const newHtml = e.currentTarget.innerHTML;
        if (newHtml === '<p><br></p>') { // Handle empty state from some browsers
            setHtml('');
            return;
        }
        setHtml(newHtml);
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
        e.preventDefault();
        const text = e.clipboardData.getData('text/plain');
        document.execCommand('insertText', false, text);
    };

    const isPlaceholderVisible = !html || html === '<p><br></p>';

    return (
        <div className="relative">
            <div
                ref={editorRef}
                onInput={handleInput}
                onPaste={handlePaste}
                contentEditable
                className={`editor-area prose dark:prose-invert max-w-none outline-none transition-all duration-3s w-full border border-slate-300 dark:border-slate-700 p-4 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-base leading-relaxed ${className}`}
                style={{ minHeight: '200px' }}
            />
            {isPlaceholderVisible && placeholder && (
                <div className="absolute top-4 left-4 text-slate-400 dark:text-slate-500 pointer-events-none">
                    {placeholder}
                </div>
            )}
        </div>
    );
};