import React from 'react';
import type { Theme } from '../types';
import { ThemeToggle } from './ThemeToggle';

const FeatherIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-800 dark:text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" />
    </svg>
);

interface HeaderProps {
    theme: Theme;
    toggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({ theme, toggleTheme }) => {
    return (
        <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-sm dark:shadow-none sticky top-0 z-20 border-b border-slate-200 dark:border-slate-800">
            <div className="container mx-auto px-4 sm:px-6 md:px-8 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <FeatherIcon />
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200">AIJournalist</h1>
                </div>
                <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
            </div>
        </header>
    );
};