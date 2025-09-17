import React from 'react';

interface NotificationProps {
    message: string;
    type: 'info' | 'success' | 'error';
}

const colorClasses = {
    info: 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-800',
    success: 'bg-accent-teal text-white',
    error: 'bg-accent-pink text-white',
};

export const Notification: React.FC<NotificationProps> = ({ message, type }) => {
    return (
        <div 
            className={`fixed bottom-5 right-5 py-3 px-5 rounded-lg shadow-lg transition-all duration-300 flex items-center gap-3 z-50 animate-fade-in-up ${colorClasses[type]}`}
        >
            <p className="font-medium">{message}</p>
        </div>
    );
};