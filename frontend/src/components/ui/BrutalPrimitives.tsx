import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';
import { X, AlertTriangle } from 'lucide-react';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-display text-sm font-bold uppercase tracking-wide border-3 border-primary-black rounded-none shadow-brutal-md transition-transform duration-75 select-none focus-visible:outline focus-visible:outline-3 focus-visible:outline-action-blue focus-visible:outline-offset-2 active:translate-x-[2px] active:translate-y-[2px] active:shadow-brutal-pressed disabled:bg-surface-highest disabled:border-[#747878] disabled:text-ink-muted disabled:shadow-none disabled:cursor-not-allowed disabled:translate-x-0 disabled:translate-y-0 min-h-[44px] px-4 py-2',
  {
    variants: {
      variant: {
        green: 'bg-action-green text-white hover:bg-[#1f8a38]',
        blue: 'bg-action-blue text-white hover:bg-[#0044cc]',
        yellow: 'bg-accent-yellow text-primary-black hover:bg-[#ffd633]',
        red: 'bg-hazard-red text-white hover:bg-[#c52d21]',
        outline: 'bg-white text-primary-black hover:bg-accent-yellow',
        dark: 'bg-primary-black text-white hover:bg-[#333333]',
      },
      size: {
        sm: 'min-h-[38px] px-3 py-1.5 text-xs shadow-brutal-sm',
        md: 'min-h-[44px] px-4 py-2 text-sm',
        lg: 'min-h-[52px] px-6 py-3 text-base',
      },
    },
    defaultVariants: {
      variant: 'yellow',
      size: 'md',
    },
  }
);

export interface BrutalButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const BrutalButton = React.forwardRef<HTMLButtonElement, BrutalButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
BrutalButton.displayName = 'BrutalButton';

export const BrutalCard: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { shadow?: 'md' | 'sm' | 'none' }
> = ({ className, shadow = 'md', children, ...props }) => {
  const shadowCls =
    shadow === 'md' ? 'shadow-brutal-md' : shadow === 'sm' ? 'shadow-brutal-sm' : '';
  return (
    <div
      className={cn(
        'border-3 border-primary-black bg-surface rounded-none dark:bg-[#1f1f1f] dark:border-[#f5f0e8]',
        shadowCls,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export interface BrutalInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const BrutalInput = React.forwardRef<HTMLInputElement, BrutalInputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const inputId = id ?? React.useId();
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="font-display text-xs font-bold uppercase tracking-wider text-ink dark:text-canvas"
          >
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            'w-full border-3 border-primary-black border-b-4 bg-white px-3 py-2.5 font-sans text-base text-ink rounded-none placeholder:text-ink-muted focus:outline-none focus:border-b-action-blue dark:bg-[#252525] dark:text-canvas dark:border-canvas',
            error && 'border-b-hazard-red focus:border-b-hazard-red',
            className
          )}
          {...props}
        />
        {error && (
          <p className="font-display text-xs font-bold text-hazard-red uppercase">{error}</p>
        )}
      </div>
    );
  }
);
BrutalInput.displayName = 'BrutalInput';

export const BrutalBadge: React.FC<
  React.HTMLAttributes<HTMLSpanElement> & {
    tone?: 'yellow' | 'green' | 'blue' | 'red' | 'neutral' | 'black';
  }
> = ({ className, tone = 'yellow', children, ...props }) => {
  const tones: Record<string, string> = {
    yellow: 'bg-accent-yellow text-primary-black',
    green: 'bg-action-green text-white',
    blue: 'bg-action-blue text-white',
    red: 'bg-hazard-red text-white',
    neutral: 'bg-surface-high text-ink',
    black: 'bg-primary-black text-white',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 border-2 border-primary-black px-2 py-0.5 font-display text-xs font-bold uppercase tracking-wider rounded-none',
        tones[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

export const BrutalModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          'w-full border-3 border-primary-black bg-white shadow-brutal-md rounded-none dark:bg-[#1e1e1e]',
          maxWidth
        )}
      >
        <div className="flex items-center justify-between border-b-3 border-primary-black bg-accent-yellow px-4 py-3">
          <h2 className="font-display text-lg font-bold uppercase text-primary-black">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center border-2 border-primary-black bg-white text-primary-black hover:bg-hazard-red hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={3} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

export const BrutalAlert: React.FC<{
  tone?: 'error' | 'warning' | 'success' | 'info';
  title: string;
  description?: string;
  action?: React.ReactNode;
  hazard?: boolean;
}> = ({ tone = 'error', title, description, action, hazard = false }) => {
  const styles = {
    error: 'bg-error-bg text-error-ink',
    warning: 'bg-accent-yellow text-primary-black',
    success: 'bg-[#d4f5dc] text-[#14532d]',
    info: 'bg-[#dbeafe] text-[#1e3a8a]',
  };

  return (
    <div className="border-3 border-primary-black shadow-brutal-sm">
      {hazard && (
        <div className="hazard-stripes px-4 py-1.5 text-white font-display text-xs font-bold uppercase tracking-widest">
          CRITICAL RECOVERY ALERT
        </div>
      )}
      <div className={cn('flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4', styles[tone])}>
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" strokeWidth={2.5} />
          <div>
            <p className="font-display text-sm font-bold uppercase">{title}</p>
            {description && <p className="mt-1 text-sm font-sans">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  );
};

export const BrutalEmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <BrutalCard className="p-8 text-center">
    <h3 className="font-display text-xl font-bold uppercase text-ink dark:text-canvas">{title}</h3>
    <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{description}</p>
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </BrutalCard>
);
