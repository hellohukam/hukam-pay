import type { ReactNode } from 'react';

interface BadgeProps {
  variant?: 'teal' | 'amber' | 'success' | 'danger' | 'gray' | 'outline';
  size?: 'sm' | 'md';
  children: ReactNode;
  className?: string;
}

export default function Badge({ variant = 'teal', size = 'sm', children, className = '' }: BadgeProps) {
  const base = 'inline-flex items-center font-sora font-medium rounded-pill whitespace-nowrap';

  const variants = {
    teal: 'bg-brand-teal-light text-brand-teal-dark dark:bg-brand-teal/20 dark:text-brand-teal-mid',
    amber: 'bg-brand-amber-light text-brand-amber dark:bg-brand-amber/20 dark:text-amber-400',
    success: 'bg-emerald-100 text-success dark:bg-emerald-900/30 dark:text-emerald-400',
    danger: 'bg-red-100 text-danger dark:bg-red-900/30 dark:text-red-400',
    gray: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
    outline: 'border border-gray-300 text-gray-600 dark:border-gray-600 dark:text-gray-400',
  };

  const sizes = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-sm px-3 py-1 gap-1.5',
  };

  return (
    <span className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}>
      {children}
    </span>
  );
}
