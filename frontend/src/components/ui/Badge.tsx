import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'high' | 'medium' | 'low' | 'neutral' | 'teal' | 'error' | 'warning';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  children,
  className = '',
  ...props
}) => {
  const variantClasses = {
    high: 'bg-primary-container text-primary border-primary/20',
    medium: 'bg-primary-container/70 text-primary border-primary/20',
    low: 'bg-surface-lowest text-on-surface-variant border-outline-variant',
    neutral: 'bg-surface-lowest text-on-surface-variant border-outline-variant',
    teal: 'bg-primary-container text-primary border-primary/20',
    error: 'bg-error-container text-error border-error/30',
    warning: 'bg-risk-medium-bg text-risk-medium-fg border-risk-medium-fg/30',
  }[variant];

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs font-semibold',
  }[size];

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border font-medium ${sizeClasses} ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};

