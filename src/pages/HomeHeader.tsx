import { useEffect, useState } from 'react';
import { useT, type Key } from '../hooks/i18n';
import { useStyle } from '../hooks/util';
import LanguageSelect from '../components/common/LanguageSelect';
import StylePicker from '../components/ui/StylePicker';

const LINKS: { href: string; label: Key }[] = [
    { href: '#features',  label: 'home.nav.features' },
    { href: '#flow',      label: 'home.nav.flow' },
    { href: '#start',     label: 'home.start' },
    { href: '#endpoints', label: 'home.endpoints' },
];

const linkCls = (on: boolean) =>
    `relative rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
        on ? 'bg-accent text-white shadow-md shadow-accent/30' : 'text-muted hover:bg-accent/10 hover:text-accent'
    }`;

/** The link of the section currently under the header ('' while at the top of the page). */
function useActiveSection() {
    const [active, setActive] = useState('');

    useEffect(() => {
        const update = () => {
            let current = '';
            for (const { href } of LINKS) {
                const el = document.querySelector(href);
                if (el && el.getBoundingClientRect().top <= 120) current = href;
            }
            // the last section may be too short to reach the header
            const atBottom = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
            if (atBottom) current = LINKS[LINKS.length - 1].href;
            setActive(current);
        };
        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        return () => {
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
        };
    }, []);

    return active;
}

export default function HomeHeader() {
    const t = useT();
    const [style, setStyle] = useStyle();
    const [open, setOpen] = useState(false);
    const active = useActiveSection();

    // close the menu with Escape
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    return (
        <header className="sticky top-0 z-40 border-b border-line bg-panel/90 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
                <a href="/" className="flex min-w-0 items-center gap-2.5" aria-label={t('app.name')}>
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent font-khmer text-lg font-bold text-white">ក</span>
                    <span className="truncate font-head text-base font-bold">{t('app.name')}</span>
                </a>

                {/* desktop menu */}
                <nav className="hidden items-center gap-1 rounded-full border border-line bg-page/70 p-1 md:flex">
                    {LINKS.map((l) => (
                        <a key={l.href} href={l.href} aria-current={active === l.href ? 'location' : undefined}
                           className={linkCls(active === l.href)}>
                            {t(l.label)}
                        </a>
                    ))}
                </nav>

                <div className="flex items-center gap-2 sm:gap-3">
                    <StylePicker value={style} onChange={setStyle} />
                    <LanguageSelect />
                    <a href="/sign-in"
                       className="hidden rounded-lg border border-line px-3 py-2 text-sm font-medium transition-colors hover:border-accent hover:text-accent sm:block">
                        {t('home.login')}
                    </a>

                    {/* mobile "more" button */}
                    <button type="button" onClick={() => setOpen((o) => !o)}
                            aria-expanded={open} aria-controls="home-menu" aria-label={t('home.menu')}
                            className="grid size-9 place-items-center rounded-lg border border-line transition hover:border-accent hover:text-accent md:hidden">
                        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
                        </svg>
                    </button>
                </div>
            </div>

            {/* mobile menu panel */}
            {open && (
                <nav id="home-menu" className="border-t border-line bg-panel px-4 py-3 md:hidden">
                    <div className="mx-auto flex max-w-5xl flex-col gap-1">
                        {LINKS.map((l) => (
                            <a key={l.href} href={l.href} onClick={() => setOpen(false)}
                               aria-current={active === l.href ? 'location' : undefined}
                               className={linkCls(active === l.href)}>
                                {t(l.label)}
                            </a>
                        ))}
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:hidden">
                            <a href="/sign-in"
                               className="rounded-lg border border-line px-3 py-2 text-center text-sm font-medium hover:border-accent hover:text-accent">
                                {t('home.login')}
                            </a>
                            <a href="/sign-up"
                               className="rounded-lg bg-accent px-3 py-2 text-center text-sm font-semibold text-white">
                                {t('home.register')}
                            </a>
                        </div>
                    </div>
                </nav>
            )}
        </header>
    );
}