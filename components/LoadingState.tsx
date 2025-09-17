import React from 'react';

const ProminentSpinner = () => <div className="w-8 h-8 border-4 border-slate-200 dark:border-slate-700 border-t-slate-500 dark:border-t-slate-400 rounded-full animate-spin"></div>;

interface LoadingStateProps {
    message: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ message }) => {
    return (
        <div className="flex flex-col items-center justify-center p-8 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 min-h-[300px]">
            <ProminentSpinner />
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-300 font-semibold">{message}</p>
        </div>
    );
};