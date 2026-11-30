import type { ButtonHTMLAttributes, ReactNode } from 'react';

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
    return (
        <section className={`flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-panel ${className}`}>
            {children}
        </section>
    );
}

export function PanelHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
            <h2 className="font-head text-base font-bold">{title}</h2>
            {sub && <div className="mt-0.5 truncate font-code text-xs text-muted">{sub}</div>}
        </div>
        {actions}
        </div>
    );
}

const variants = {
    primary: 'bg-accent px-4 py-2 text-accent-on hover:brightness-110',
    ghost: 'border border-line bg-panel px-3 py-1.5 font-medium hover:border-accent hover:text-accent',
    quiet: 'px-3 py-1.5 font-medium text-accent hover:bg-accent-soft',
    danger: 'px-3 py-1.5 font-medium text-muted hover:bg-bad-soft hover:text-bad',
};

export function Button({ variant = 'ghost', className = '', ...rest }:
    ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants }) {
    return (
        <button type="button"
                className={`inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${focus} ${variants[variant]} ${className}`}
                {...rest} />
    );
}

export function Badge({ children }: { children: string }) {
    return (
        <span className="rounded-md bg-accent-soft px-1.5 py-px font-code text-[10px] font-bold uppercase tracking-wider text-accent">
            {children}
        </span>
    );
}
