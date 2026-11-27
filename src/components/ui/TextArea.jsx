import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function TextArea({ className, label, error, containerClassName, ...props }) {
    return (
        <div className={twMerge("w-full", containerClassName)}>
            {label && (
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {label}
                </label>
            )}
            <textarea
                className={twMerge(
                    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-medical-500 focus:outline-none focus:ring-1 focus:ring-medical-500 transition-colors shadow-sm min-h-[100px]",
                    error && "border-red-500 focus:border-red-500 focus:ring-red-500",
                    className
                )}
                {...props}
            />
            {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
    );
}
