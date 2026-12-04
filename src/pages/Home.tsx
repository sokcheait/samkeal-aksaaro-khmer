import { useEffect, useState } from 'react';
import { useT, type Key } from '../hooks/i18n';
import { useCopy } from '../hooks/util';
import HomeHeader from './HomeHeader';

// Used for real requests. Empty = same origin, so the Vite proxy (dev) or vercel.json (prod) handles it.
const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/+$/, '');
// Only shown in the curl example.
const API_SHOWN = API_BASE || window.location.origin;

const CURL = `curl -X POST ${API_SHOWN}/id-card-ocr \\
    -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \\
    -F "image=@id-card.jpg"`;

type Status = 'checking' | 'ok' | 'down';

const STATUS_UI: Record<Status, { dot: string; text: Key }> = {
    checking: { dot: 'bg-muted',       text: 'home.status.checking' },
    ok:       { dot: 'bg-emerald-500', text: 'home.status.ok' },
    down:     { dot: 'bg-bad',         text: 'home.status.down' },
};

const FEATURES: { title: Key; text: Key; img?: string }[] = [
    { title: 'home.f1.title', text: 'home.f1.text', img: '/img/id-card.png' },
    { title: 'home.f2.title', text: 'home.f2.text', img: '/img/passport.png' },
    { title: 'home.f3.title', text: 'home.f3.text', img: '/img/security.png' },
];

const STEPS: Key[] = ['home.s1', 'home.s2', 'home.s3'];

const ENDPOINT_LIST: { method: 'GET' | 'POST'; path: string; desc: Key }[] = [
    { method: 'POST', path: '/id-card-ocr',  desc: 'home.ep.id' },
    { method: 'POST', path: '/passport-ocr', desc: 'home.ep.passport' },
    { method: 'GET',  path: '/api/health',   desc: 'home.ep.health' },
];

const INFO: Key[] = ['home.i1', 'home.i2', 'home.i3'];

const card = 'rounded-2xl border border-line bg-panel';
const primaryBtn = 'rounded-xl bg-accent px-6 py-3 font-semibold text-white shadow-lg shadow-accent/25 transition hover:-translate-y-0.5 hover:opacity-95 active:translate-y-0';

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

    const ui = STATUS_UI[status];

    return (
        <div className="flex min-h-dvh flex-col bg-page">
            <HomeHeader />
            <main className="mx-auto w-full max-w-5xl px-4 sm:px-6">
                {/* Hero */}
                <section className="py-14 text-center sm:py-20">
                    <div className={`${card} mb-5 inline-flex items-center gap-2 rounded-full px-4 py-1 text-sm`}>
                        <span className={`size-2.5 rounded-full ${ui.dot}`} />
                        <span className="text-muted">{t(ui.text)}</span>
                    </div>
                    <h1 className="mx-auto max-w-3xl font-head text-3xl font-bold leading-snug sm:text-5xl sm:leading-tight">
                        {t('home.title1')}{' '}
                        <span className="text-accent">{t('home.title2')}</span>
                    </h1>
                    <p className="mx-auto mt-5 max-w-2xl text-lg leading-9 text-muted">{t('home.intro')}</p>
                    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                        <a href="#start" className={primaryBtn}>{t('home.howto')}</a>
                    </div>
                </section>

                {/* Features */}
                <section id="features" className="grid scroll-mt-16 gap-4 pb-14 sm:grid-cols-3">
                    {FEATURES.map((f, i) => (
                        <div key={f.title} className={`${card} overflow-hidden shadow-sm`}>
                            {f.img ? (
                                <img src={f.img} alt="" loading="lazy" decoding="async"
                                    className="aspect-[16/9] w-full border-b border-line bg-page object-cover" />
                            ) : (
                                <div className="px-6 pt-6">
                                    <div className="grid size-10 place-items-center rounded-lg bg-accent/10 font-bold text-accent">{i + 1}</div>
                                </div>
                            )}
                            <div className="p-6">
                                <h2 className="font-head text-lg font-semibold">{t(f.title)}</h2>
                                <p className="mt-2 text-muted">{t(f.text)}</p>
                            </div>
                        </div>
                    ))}
                </section>

                {/* Quick start */}
                <section id="start" className="scroll-mt-16 pb-14">
                    <h2 className="font-head text-2xl font-bold">{t('home.start')}</h2>
                    <ol className="mt-5 grid gap-4 sm:grid-cols-3">
                        {STEPS.map((s, i) => (
                            <li key={s} className={`${card} p-5`}>
                                <span className="text-sm font-semibold text-accent">{t('home.step')} {i + 1}</span>
                                <p className="mt-1">{t(s)}</p>
                            </li>
                        ))}
                    </ol>

                    <div className={`${card} mt-6 overflow-hidden`}>
                        <div className="flex items-center justify-between border-b border-line px-4 py-2">
                            <span className="text-sm text-muted">{t('home.curl')}</span>
                            <button type="button" onClick={() => copy(CURL, 'curl')}
                                    className="rounded-md border border-line px-3 py-1 text-xs transition hover:border-accent hover:text-accent">
                                {copied === 'curl' ? t('home.copied') : t('home.copy')}
                            </button>
                        </div>
                        <pre className="overflow-x-auto bg-page p-4 font-code text-sm leading-7">{CURL}</pre>
                    </div>
                </section>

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
        </div>
    );
}