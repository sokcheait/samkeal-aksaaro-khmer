import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/primitives';
import { useLang, useT } from '../../hooks/i18n'; // the path of your i18n file (the one that exports useT)
import type { Key } from '../../hooks/i18n';

// empty in development (the Vite proxy handles /api); set VITE_API_URL for the deployed site
const API_URL = ((import.meta as unknown as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL ?? '').replace(/\/$/, '');

const REFRESH_MS = 30_000;

type State = 'checking' | 'ok' | 'down';
interface Check {
    state: State;
    ms: number | null;     // how long the request took
    detail?: string;       // 'connect' when the server could not be reached, otherwise e.g. 'HTTP 500'
}

const CHECKS = [
    { key: 'api', label: 'dash.api', path: '/api/health' },
    { key: 'db', label: 'dash.database', path: '/api/ready' },
] as const satisfies readonly { key: string; label: Key; path: string }[];
type CheckKey = (typeof CHECKS)[number]['key'];

const initial: Record<CheckKey, Check> = {
    api: { state: 'checking', ms: null },
    db: { state: 'checking', ms: null },
};

async function ping(path: string, signal: AbortSignal): Promise<Check> {
    const t0 = performance.now();
    try {
        const r = await fetch(`${API_URL}${path}`, { signal, cache: 'no-store' });
        const ms = Math.round(performance.now() - t0);
        return r.ok ? { state: 'ok', ms } : { state: 'down', ms, detail: `HTTP ${r.status}` };
    } catch {
        return { state: 'down', ms: null, detail: 'connect' };
    }
}

function Icon({ children, className = 'size-7' }: { children: ReactNode; className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8}
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
    );
}

const TOOLS: { to: string; title: Key; text: Key; icon: ReactNode }[] = [
    {
        to: '/id-card',
        title: 'dash.id.title',
        text: 'dash.id.text',
        icon: (
            <Icon>
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <circle cx="9" cy="11" r="2" />
                <path d="M6 16c.6-1.4 1.8-2 3-2s2.4.6 3 2M15 10h3M15 13h3" />
            </Icon>
        ),
    },
    {
        to: '/passport',
        title: 'dash.passport.title',
        text: 'dash.passport.text',
        icon: (
            <Icon>
                <rect x="5" y="3" width="14" height="18" rx="2" />
                <circle cx="12" cy="10" r="3" />
                <path d="M9 17h6" />
            </Icon>
        ),
    },
    {
        to: '/face-compare',
        title: 'dash.face.title',
        text: 'dash.face.text',
        icon: (
            <Icon>
                <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
                <circle cx="12" cy="10" r="2.5" />
                <path d="M8.5 16c.7-1.6 2-2.3 3.5-2.3s2.8.7 3.5 2.3" />
            </Icon>
        ),
    },
];

const TIPS: Key[] = ['dash.tip1', 'dash.tip2', 'dash.tip3', 'dash.tip4'];

function StatusPill({ label, check, t }: { label: string; check: Check; t: (k: Key) => string }) {
    const dot =
        check.state === 'ok' ? 'bg-emerald-500' : check.state === 'down' ? 'bg-bad' : 'animate-pulse bg-amber-500';
    const text =
        check.state === 'checking'
            ? t('dash.checking')
            : check.state === 'ok'
              ? `${t('dash.online')}${check.ms !== null ? ` · ${check.ms} ms` : ''}`
              : check.detail === 'connect'
                ? t('dash.cannotConnect')
                : check.detail ?? t('dash.offline');
    return (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-page px-3 py-2.5">
            <span className={`size-2.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
            <div className="min-w-0">
                <p className="text-sm font-medium">{label}</p>
                <p className={`truncate text-xs ${check.state === 'down' ? 'text-bad' : 'text-muted'}`}>{text}</p>
            </div>
        </div>
    );
}

export default function Dashboard() {
    const t = useT();
    const [lang] = useLang();

    const [checks, setChecks] = useState<Record<CheckKey, Check>>(initial);
    const [checkedAt, setCheckedAt] = useState<Date | null>(null);
    const [busy, setBusy] = useState(false);
    const abortRef = useRef<AbortController | null>(null);

    const refresh = useCallback(async () => {
        abortRef.current?.abort(); // a newer check replaces an older one that is still running
        const ac = new AbortController();
        abortRef.current = ac;

        setBusy(true);
        setChecks((prev) => ({
            api: prev.api.state === 'ok' ? prev.api : { state: 'checking', ms: null },
            db: prev.db.state === 'ok' ? prev.db : { state: 'checking', ms: null },
        }));

        const [api, db] = await Promise.all(CHECKS.map((c) => ping(c.path, ac.signal)));
        if (ac.signal.aborted) return;
        setChecks({ api, db });
        setCheckedAt(new Date());
        setBusy(false);
    }, []);

    useEffect(() => {
        refresh();
        const id = window.setInterval(() => { if (!document.hidden) refresh(); }, REFRESH_MS);
        return () => {
            window.clearInterval(id);
            abortRef.current?.abort();
        };
    }, [refresh]);

    const allOk = CHECKS.every((c) => checks[c.key].state === 'ok');
    const anyDown = CHECKS.some((c) => checks[c.key].state === 'down');
    const km = lang === 'km';

    return (
        // font-khmer: the Khmer font your other pages use for Khmer text
        <div className={`space-y-6 ${km ? 'font-khmer' : ''}`}>
            <div>
                <h2 className="font-head text-2xl font-bold">{t('dash.title')}</h2>
                <p className="text-sm text-muted">{t('dash.subtitle')}</p>
            </div>

            {/* tools */}
            <section aria-label={t('dash.title')} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {TOOLS.map((tool) => (
                    <Link key={tool.to} to={tool.to}
                          className="group flex flex-col gap-4 rounded-3xl border border-line bg-panel p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                        <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">{tool.icon}</span>
                        <div className="min-w-0 flex-1">
                            <h3 className="font-head text-lg font-semibold">{t(tool.title)}</h3>
                            <p className="mt-1 text-sm text-muted">{t(tool.text)}</p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                            {t('dash.open')}
                            <Icon className="size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none">
                                <path d="M5 12h14M13 6l6 6-6 6" />
                            </Icon>
                        </span>
                    </Link>
                ))}
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
                {/* service status */}
                <section aria-label={t('dash.status.title')} className="space-y-3 rounded-3xl border border-line bg-panel p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <h3 className="font-head text-lg font-semibold">{t('dash.status.title')}</h3>
                            <p aria-live="polite" className={`text-xs ${anyDown ? 'text-bad' : 'text-muted'}`}>
                                {anyDown ? t('dash.status.down') : allOk ? t('dash.status.ok') : t('dash.status.checking')}
                            </p>
                        </div>
                        <Button onClick={refresh} disabled={busy} className="h-8 shrink-0 text-xs">
                            {busy ? t('dash.checking') : t('dash.refresh')}
                        </Button>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                        {CHECKS.map((c) => (
                            <StatusPill key={c.key} label={t(c.label)} check={checks[c.key]} t={t} />
                        ))}
                    </div>

                    <p className="text-xs text-muted">
                        {checkedAt
                            ? `${t('dash.lastChecked')} ${checkedAt.toLocaleTimeString(km ? 'km-KH' : undefined)}${km ? '។' : '.'} `
                            : ''}
                        {t('dash.statusNote')}
                    </p>
                </section>

                {/* tips */}
                <section aria-label={t('dash.tips.title')} className="space-y-3 rounded-3xl border border-line bg-panel p-5 shadow-sm">
                    <h3 className="font-head text-lg font-semibold">{t('dash.tips.title')}</h3>
                    <ul className="space-y-2.5">
                        {TIPS.map((k) => (
                            <li key={k} className="flex items-start gap-3 text-sm">
                                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                                    <Icon className="size-3.5"><path d="m5 12 5 5 9-10" /></Icon>
                                </span>
                                <span>{t(k)}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </div>
    );
}