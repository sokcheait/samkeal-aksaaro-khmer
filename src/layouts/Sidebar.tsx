import { NavLink } from 'react-router-dom';
import type { ReactNode } from 'react';

interface Item {
    label: string;
    to: string;
    icon: ReactNode;
    adminOnly?: boolean;
}
interface Props {
    isAdmin?: boolean;
}

const Icon = ({ children }: { children: ReactNode }) => (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor"
         strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
    </svg>
);

const items: Item[] = [
    { label: 'Dashboard', to: '/dashboard',
      icon: <Icon><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></Icon> },
    { label: 'Users', to: '/users', adminOnly: true,
      icon: <Icon><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .6 3.3 2.4 3.5 5.2" /></Icon> },
    { label: 'ID Card OCR', to: '/id-card',
      icon: <Icon><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M6 16c.6-1.4 1.8-2 3-2s2.4.6 3 2M15 10h3M15 13h3" /></Icon> },
    { label: 'Passport OCR', to: '/passport',
      icon: <Icon><rect x="5" y="3" width="14" height="18" rx="2" /><circle cx="12" cy="10" r="3" /><path d="M9 17h6" /></Icon> },
    { label: 'Face Compare', to: '/face-compare',
      icon: <Icon><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" /><circle cx="12" cy="10" r="2.5" /><path d="M8.5 16c.7-1.6 2-2.3 3.5-2.3s2.8.7 3.5 2.3" /></Icon> },
    { label: 'Settings', to: '/settings',
      icon: <Icon><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" /></Icon> },
    { label: 'About', to: '/about',
      icon: <Icon><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></Icon> },
];

export default function Sidebar() {
    return (
        // the aside only reserves space in the layout
        <aside className="shrink-0 lg:w-60">
            {/* on desktop the nav is fixed to the viewport: it never scrolls with the page */}
            <nav aria-label="Main"
                 className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-panel p-1.5 shadow-sm
                            lg:fixed lg:top-18 lg:z-20 lg:h-[calc(100dvh-5.5rem)] lg:w-60
                            lg:flex-col lg:gap-0.5 lg:overflow-y-auto lg:overflow-x-hidden lg:p-2">
                <p className="hidden px-3 pb-1 pt-2 font-code text-[11px] uppercase tracking-widest text-muted lg:block">
                    Menu
                </p>

                {items.map((item) => (
                    <NavLink key={item.to} to={item.to}
                        className={({ isActive }) =>
                            `group relative flex items-center gap-3 whitespace-nowrap rounded-xl px-2.5 py-2
                             text-sm transition-all duration-200
                             ${isActive
                                 ? 'bg-accent font-semibold text-white shadow-md ring-1 ring-accent/30 lg:translate-x-0.5'
                                 : 'text-muted hover:bg-accent-soft hover:text-accent'}`}>
                        {({ isActive }) => (
                            <>
                                <span className={`grid size-8 shrink-0 place-items-center rounded-lg transition-colors
                                                  ${isActive ? 'bg-white/20' : 'bg-page group-hover:bg-white/60'}`}>
                                    {item.icon}
                                </span>
                                <span className="flex-1">{item.label}</span>
                                <span aria-hidden="true"
                                      className={`hidden size-1.5 rounded-full bg-white transition-all lg:block
                                                  ${isActive ? 'scale-100 opacity-100' : 'scale-0 opacity-0'}`} />
                            </>
                        )}
                    </NavLink>
                ))}

                <p className="mt-auto hidden px-3 py-2 font-code text-[11px] text-muted lg:block">
                    v1.0
                </p>
            </nav>
        </aside>
    );
}