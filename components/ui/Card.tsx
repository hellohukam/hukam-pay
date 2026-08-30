import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'teal' | 'amber' | 'dark';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
  onClick?: () => void;
}

export default function Card({
  children,
  className = '',
  variant = 'default',
  padding = 'md',
  hover = false,
  onClick,
}: CardProps) {
  const base = 'rounded-card border transition-all duration-150';

  const variants = {
    default: 'bg-white border-gray-200 dark:bg-gray-900 dark:border-gray-800',
    teal: 'bg-brand-teal-light border-brand-teal/20 dark:bg-brand-teal/10 dark:border-brand-teal/20',
    amber: 'bg-brand-amber-light border-brand-amber/20 dark:bg-brand-amber/10 dark:border-brand-amber/20',
    dark: 'bg-gray-900 border-gray-800 text-white dark:bg-gray-950 dark:border-gray-800',
  };

  const paddings = {
    none: '',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
  };

  const hoverClass = hover ? 'cursor-pointer hover:scale-[1.01] active:scale-[0.99]' : '';
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      className={`${base} ${variants[variant]} ${paddings[padding]} ${hoverClass} ${className}`}
      onClick={onClick}
    >
      {children}
    </Tag>
  );
}
