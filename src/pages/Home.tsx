import { useEffect,useId , useState } from 'react';
import { useT, type Key } from '../hooks/i18n';
import { useCopy } from '../hooks/util';
import ApiFlow from './ApiFlow';
import HomeHeader from './HomeHeader';
import DocumentScan from '../components/ui/DocumentScan';
import QuickStart from '../components/ui/QuickStart';
import Logo from "../components/common/Logo";

// Used for real requests. Empty = same origin (the Vite proxy handles it in development).
// In production the frontend is static files, so set VITE_API_URL to the API's address when you build it.
const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/+$/, '');
// Only shown in the curl example.
const API_SHOWN = API_BASE || window.location.origin;

const CURL = `curl -X POST ${API_SHOWN}/api/id-card-ocr \\
    -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \\
    -F "image=@id-card.jpg"`;

type Status = 'checking' | 'ok' | 'down';

const STATUS_UI: Record<Status, { dot: string; text: Key }> = {
    checking: { dot: 'bg-muted',       text: 'home.status.checking' },
    ok:       { dot: 'bg-emerald-500', text: 'home.status.ok' },
    down:     { dot: 'bg-bad',         text: 'home.status.down' },
};

const FEATURES: { title: Key; text: Key; icon: string }[] = [
    // f1: ID card
    { title: 'home.f1.title', text: 'home.f1.text', icon: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM8 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5 16c.6-1.6 5.4-1.6 6 0M14 10h4M14 14h4' },
    // f2: passport
    { title: 'home.f2.title', text: 'home.f2.text', icon: 'M6 2h12a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1ZM12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM8 9h8M12 5c-2 2-2 6 0 8M12 5c2 2 2 6 0 8M9 18h6' },
    // f7: face compare (placed next to the two scanners)
    { title: 'home.f7.title', text: 'home.f7.text', icon: 'M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8.5 17c.7-1.6 2-2.3 3.5-2.3s2.8.7 3.5 2.3' },
    // f3: security
    { title: 'home.f3.title', text: 'home.f3.text', icon: 'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11ZM9 12l2 2 4-4' },
    // f4: crop and straighten
    { title: 'home.f4.title', text: 'home.f4.text', icon: 'M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2' },
    // f5: address
    { title: 'home.f5.title', text: 'home.f5.text', icon: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z' },
    // f6: wrong document
    { title: 'home.f6.title', text: 'home.f6.text', icon: 'M12 3 2 20h20L12 3ZM12 10v4M12 17h.01' },
];

const STEPS: Key[] = ['home.s1', 'home.s2', 'home.s3'];

const ENDPOINT_LIST: { method: 'GET' | 'POST'; path: string; desc: Key }[] = [
    { method: 'POST', path: '/api/id-card-ocr',  desc: 'home.ep.id' },
    { method: 'POST', path: '/api/passport-ocr', desc: 'home.ep.passport' },
    { method: 'POST', path: '/api/face-compare', desc: 'home.ep.face' },
    { method: 'GET',  path: '/api/health',   desc: 'home.ep.health' },
];

const INFO: Key[] = ['home.i1', 'home.i2', 'home.i3', 'home.i5'];

const card = 'rounded-2xl border border-line bg-panel';
const primaryBtn = 'rounded-xl bg-accent px-6 py-3 font-semibold text-white shadow-lg shadow-accent/25 transition hover:-translate-y-0.5 hover:opacity-95 active:translate-y-0';

const FOOTER_LINKS: { href: string; label: Key }[] = [
    { href: '#features',  label: 'home.nav.features' },
    { href: '#flow',      label: 'home.nav.flow' },
    { href: '#start',     label: 'home.start' },
    { href: '#endpoints', label: 'home.endpoints' },
];

const footerLink = 'inline-block text-sm text-muted transition duration-200 hover:translate-x-1 hover:text-accent';

function HomeFooter() {
    const t = useT();

    return (
        <footer className="relative border-t border-line bg-panel">
            <span aria-hidden="true" className="absolute inset-x-0 -top-px h-px bg-linear-to-r from-transparent via-accent to-transparent" />

            <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:grid-cols-[2fr_1fr_1fr] sm:px-6">
                <div>
                    <div className="flex items-center gap-2.5">
                        <Logo/>
                    </div>
                    <p className="mt-3 max-w-sm text-sm leading-7 text-muted">{t('home.intro')}</p>
                </div>

                <nav aria-label={t('home.menu')}>
                    <ul className="space-y-2.5">
                        {FOOTER_LINKS.map((l) => (
                            <li key={l.href}><a href={l.href} className={footerLink}>{t(l.label)}</a></li>
                        ))}
                    </ul>
                </nav>

                <ul className="space-y-2.5">
                    <li><a href="/sign-in" className={footerLink}>{t('home.login')}</a></li>
                    <li><a href="/sign-up" className={footerLink}>{t('home.register')}</a></li>
                </ul>
            </div>

            <div className="border-t border-line">
                <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
                    <p className="text-xs text-muted">© {new Date().getFullYear()} {t('app.name')}</p>
                    <a href="#top" aria-label="Back to top"
                       className="grid size-9 place-items-center rounded-full border border-line text-muted transition duration-200 hover:-translate-y-1 hover:border-accent hover:bg-accent hover:text-white">
                        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}
                             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M12 19V5M5 12l7-7 7 7" />
                        </svg>
                    </a>
                </div>
            </div>
        </footer>
    );
}

export default function Home() {
    const t = useT();
    const { copied, copy } = useCopy();
    const [status, setStatus] = useState<Status>('checking');

    useEffect(() => {
        let alive = true;
        const url = `${API_BASE}/api/health`;
        fetch(url, { headers: { Accept: 'application/json' } })
            .then((r) => {
                // A 200 that is not JSON means the proxy sent us the React page, not the API.
                const isJson = (r.headers.get('content-type') ?? '').includes('application/json');
                if (alive) setStatus(r.ok && isJson ? 'ok' : 'down');
            })
            .catch((e) => {
                console.warn('health check failed:', url, e);
                if (alive) setStatus('down');
            });
        return () => { alive = false; };
    }, []);

    // animate the scroll when a nav link (#features, #start ...) is clicked
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const root = document.documentElement;
        const before = root.style.scrollBehavior;
        root.style.scrollBehavior = 'smooth';
        return () => { root.style.scrollBehavior = before; };
    }, []);

    const ui = STATUS_UI[status];

    return (
        <div id="top" className="flex min-h-dvh flex-col bg-page">
            <HomeHeader />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
                {/* Hero */}
                <section className="relative isolate grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-2">
                    {/* faint grid behind everything */}
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 -z-20 opacity-50 bg-size-[36px_36px]
                                [background-image:linear-gradient(to_right,var(--color-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-line)_1px,transparent_1px)]` can be written as `bg-[linear-gradient(to_right,var(--color-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-line)_1px,transparent_1px)]"
                    />

                    <div className="text-center lg:text-left">
                        <div className={`${card} mb-5 inline-flex items-center gap-2 rounded-full px-4 py-1 text-sm`}>
                            <span className={`size-2.5 rounded-full ${ui.dot}`} />
                            <span className="text-muted">{t(ui.text)}</span>
                        </div>
                        <h1 className="font-head text-3xl font-bold leading-snug sm:text-5xl sm:leading-tight">
                            {t('home.title1')}{' '}
                            <span className="text-accent">{t('home.title2')}</span>
                        </h1>
                        <p className="mx-auto mt-5 max-w-xl text-lg leading-9 text-muted lg:mx-0">{t('home.intro')}</p>
                        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                            <a href="#start" className={primaryBtn}>{t('home.howto')}</a>
                        </div>
                    </div>

                    <DocumentScan />
                </section>

                {/* Features: infinite horizontal scroll */}
                <section id="features" className="scroll-mt-16 pb-14">
                    <div className="group/marquee overflow-hidden mask-x-from-90% motion-reduce:overflow-x-auto">
                        <div className="flex w-max animate-marquee group-hover/marquee:[animation-play-state:paused] motion-reduce:animate-none">
                            {/* two identical sets: when the first has scrolled away, the loop restarts unnoticed */}
                            {[0, 1].map((copyIndex) => (
                                <div
                                    key={copyIndex}
                                    aria-hidden={copyIndex === 1}
                                    className={`flex shrink-0 gap-5 py-4 pr-5 ${copyIndex === 1 ? 'motion-reduce:hidden' : ''}`}
                                >
                                    {FEATURES.map((f, i) => (
                                        <article
                                            key={f.title}
                                            className="group relative w-72 shrink-0 overflow-hidden rounded-3xl border border-line bg-panel p-6 shadow-sm transition duration-300 hover:-translate-y-2 hover:border-accent/50 hover:shadow-xl hover:shadow-accent/15 sm:w-80"
                                        >
                                            {/* top accent line */}
                                            <span
                                                aria-hidden="true"
                                                className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-accent transition-transform duration-500 group-hover:scale-x-100"
                                            />
                                            {/* soft glow */}
                                            <span
                                                aria-hidden="true"
                                                className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-accent/10 blur-2xl transition duration-500 group-hover:scale-150 group-hover:bg-accent/20"
                                            />
                                            {/* large number */}
                                            <span
                                                aria-hidden="true"
                                                className="pointer-events-none absolute right-5 top-4 font-head text-5xl font-bold text-accent/10 transition-colors duration-300 group-hover:text-accent/25"
                                            >
                                                {String(i + 1).padStart(2, '0')}
                                            </span>

                                            <div className="relative grid size-14 place-items-center rounded-2xl bg-accent/10 text-accent ring-1 ring-accent/20 transition duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-accent group-hover:text-white">
                                                <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={1.8}
                                                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                    <path d={f.icon} />
                                                </svg>
                                            </div>

                                            <h2 className="relative mt-6 font-head text-lg font-semibold leading-8 transition-colors group-hover:text-accent">
                                                {t(f.title)}
                                            </h2>
                                            <p className="relative mt-2 text-sm leading-7 text-muted">{t(f.text)}</p>
                                        </article>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* API flow */}
                <ApiFlow />

                {/* Quick start */}
                <QuickStart />

                {/* Endpoints */}
                <section id="endpoints" className="scroll-mt-16 pb-14">
                    <h2 className="font-head text-2xl font-bold">{t('home.endpoints')}</h2>
                    <div className={`${card} mt-5 divide-y divide-line overflow-hidden`}>
                        {ENDPOINT_LIST.map((e) => (
                            <div key={e.path} className="flex flex-wrap items-start gap-3 px-5 py-4">
                                <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                                    e.method === 'POST' ? 'bg-accent/10 text-accent' : 'border border-line text-muted'}`}>
                                    {e.method}
                                </span>
                                <code className="font-code text-sm">{e.path}</code>
                                <p className="w-full text-muted sm:ml-auto sm:w-auto">{t(e.desc)}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Limits */}
                <section className="pb-16">
                    <div className="rounded-2xl border border-accent/30 bg-accent/10 p-6">
                        <h2 className="font-head text-lg font-semibold text-accent">{t('home.info')}</h2>
                        <ul className="mt-3 list-disc space-y-1 pl-6">
                            {INFO.map((k) => <li key={k}>{t(k)}</li>)}
                            <li>
                                {t('home.i4')}{' '}
                                <code className="font-code text-sm">Authorization: Bearer</code>
                            </li>
                        </ul>
                    </div>
                </section>
            </main>
            <HomeFooter />
        </div>
    );
}