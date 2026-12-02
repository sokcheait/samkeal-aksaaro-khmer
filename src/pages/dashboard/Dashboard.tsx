import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/ui/primitives';
import { confirmDialog, toast } from '../../hooks/alert';

// src/pages/Dashboard.tsx
// The numbers come from GET /stats on the Python API (the request log in the database).
// Everyone sees their own usage. Admins can switch to "Everyone".
// Style: soft panels, one hero panel (requests + success ring), pill badges, rounded bars.

const REFRESH_MS = 30_000;
const RANGES = [7, 14, 30];

type Stats = {
    generated_at: number;
    total: number;
    ok: number;
    errors: number;
    success_rate: number | null;
    avg_ms: number | null;
    last_24h: number;
    prev_24h: number;
    change_pct: number | null;
    unique_ips: number;
    by_status: Record<string, number>;
    by_path: { path: string; count: number }[];
    by_day: { date: string; count: number }[];
    recent: {
        at: number | null;
        path: string | null;
        status: number | null;
        ms: number | null;
        ip: string | null;
        app: string | null;
    }[];
};

type Scope = 'me' | 'all';

const num = (n: number | null | undefined) => (n == null ? '-' : n.toLocaleString());

const muted = 'text-sm text-muted';
const sectionTitle = 'font-head text-base font-semibold';
const panel = 'rounded-2xl border border-line bg-panel p-5 shadow-sm';

function Ring({ value }: { value: number | null }) {
    const r = 42;
    const c = 2 * Math.PI * r;
    const pct = value == null ? 0 : Math.max(0, Math.min(100, value));
    return (
        <div className="relative h-28 w-28 shrink-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" className="stroke-current text-line" />
                <circle
                    cx="50"
                    cy="50"
                    r={r}
                    fill="none"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${(pct / 100) * c} ${c}`}
                    className="stroke-current text-accent transition-all duration-700"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-head text-xl font-bold">{value == null ? '-' : `${value}%`}</span>
                <span className="text-[11px] text-muted">success</span>
            </div>
        </div>
    );
}

export default function Dashboard() {
    const { user, token } = useAuth();
    const isAdmin = user?.role === 'admin';

    const [scope, setScope] = useState<Scope>('me');
    const [days, setDays] = useState(7);
    const [stats, setStats] = useState<Stats | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [clearing, setClearing] = useState(false);

    const load = useCallback(
        async (signal?: AbortSignal) => {
            if (!token) return;
            setLoading(true);
            try {
                const r = await fetch(`/stats?days=${days}&scope=${scope}`, {
                    headers: { Authorization: `Bearer ${token}` },
                    signal,
                });
                // Read the body as text and parse it ourselves: this also works when a proxy
                // changes or drops the content-type header.
                const raw = await r.text();
                let j: Record<string, unknown> | null = null;
                try {
                    const parsed = raw ? JSON.parse(raw) : null;
                    j = parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
                } catch {
                    /* not JSON: handled below */
                }

                if (!r.ok) {
                    if (r.status === 401) throw new Error('Your session has expired. Please sign in again.');
                    if (r.status === 403) throw new Error('Only admins can see everyone\'s usage.');
                    throw new Error(typeof j?.detail === 'string' ? j.detail : `Could not load the data (HTTP ${r.status}).`);
                }
                if (!j) {
                    const type = r.headers.get('content-type') ?? 'no content-type';
                    if (/^\s*<(!doctype|html)/i.test(raw)) {
                        throw new Error(
                            'The /stats request returned a web page, not API data. Check that: (1) vite.config.ts lists ' +
                                '"stats" and "requests" and the dev server was restarted, and (2) the API at VITE_API_URL ' +
                                'is running the latest api/index.py (a deployed API also needs /stats and /requests in its rewrites).',
                        );
                    }
                    throw new Error(`Unexpected answer from /stats (HTTP ${r.status}, ${type}): ${raw.slice(0, 80)}`);
                }

                setStats(j as unknown as Stats);
                setError(null);
            } catch (e) {
                if (signal?.aborted) return;
                setError(e instanceof Error ? e.message : 'Could not load the data.');
            } finally {
                if (!signal?.aborted) setLoading(false);
            }
        },
        [token, days, scope],
    );

    // delete the saved requests of the current scope (DELETE /requests), then reload the numbers
    const clearRequests = async () => {
        if (!token || clearing) return;
        const who = scope === 'all' ? "everyone's" : 'your';
        const ok = await confirmDialog({
            title: 'Clear requests?',
            text: `This deletes all saved requests for ${who} usage and resets the numbers above. It cannot be undone.`,
            confirmText: 'Clear',
            danger: true,
        });
        if (!ok) return;
        setClearing(true);
        try {
            const r = await fetch(`/requests?scope=${scope}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!r.ok) {
                let detail = '';
                try {
                    detail = (await r.json())?.detail ?? '';
                } catch {
                    /* not JSON */
                }
                if (r.status === 401) throw new Error('Your session has expired. Please sign in again.');
                if (r.status === 403) throw new Error('Only admins can clear everyone\'s requests.');
                throw new Error(typeof detail === 'string' && detail ? detail : `Could not clear the requests (HTTP ${r.status}).`);
            }
            const body = await r.json().catch(() => null);
            const n = typeof body?.deleted === 'number' ? body.deleted : null;
            toast.success(n == null ? 'Requests cleared.' : `${n.toLocaleString()} request${n === 1 ? '' : 's'} cleared.`);
            setError(null);
            await load();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Could not clear the requests.');
        } finally {
            setClearing(false);
        }
    };

    // load now, then every 30 seconds; cancel the request when the page or the filters change
    useEffect(() => {
        const ac = new AbortController();
        load(ac.signal);
        const timer = setInterval(() => load(ac.signal), REFRESH_MS);
        return () => {
            ac.abort();
            clearInterval(timer);
        };
    }, [load]);

    const maxDay = Math.max(1, ...(stats?.by_day.map((d) => d.count) ?? [1]));
    const maxPath = Math.max(1, ...(stats?.by_path.map((p) => p.count) ?? [1]));
    const showIp = scope === 'all';
    const statusTotal = stats ? Object.values(stats.by_status).reduce((a, b) => a + b, 0) : 0;
    const lastIndex = stats ? stats.by_day.length - 1 : -1;

    const tone = (group: string) =>
        group === '4xx' || group === '5xx' ? 'bg-bad' : group === '2xx' ? 'bg-accent' : 'bg-muted';

    const seg = (on: boolean) =>
        `h-8 rounded-full px-3.5 text-sm transition-colors ${on ? 'bg-accent text-white shadow-sm' : 'text-muted hover:text-accent'}`;

    const tiles = stats
        ? [
              { title: 'Errors', value: num(stats.errors), note: 'status 400 and above', bad: stats.errors > 0 },
              { title: 'Avg response', value: stats.avg_ms == null ? '-' : `${stats.avg_ms} ms`, note: 'per request', bad: false },
              { title: 'Last 24 hours', value: num(stats.last_24h), note: `${num(stats.prev_24h)} the day before`, bad: false },
              { title: 'Unique addresses', value: num(stats.unique_ips), note: `in the last ${days} days`, bad: false },
          ]
        : [];

    return (
        <div className="mx-auto max-w-6xl space-y-6 py-2">
            {/* Header */}
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h2 className="font-head text-3xl font-bold tracking-tight">Dashboard</h2>
                    <p className={`${muted} mt-1`}>
                        {stats
                            ? `${scope === 'all' ? 'Everyone' : 'Your usage'}, updated ${new Date(stats.generated_at).toLocaleTimeString()}`
                            : 'Loading the latest numbers…'}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {isAdmin && (
                        <div className="flex rounded-full border border-line bg-panel p-1" role="group" aria-label="Whose requests">
                            <button aria-pressed={scope === 'me'} onClick={() => setScope('me')} className={seg(scope === 'me')}>
                                My usage
                            </button>
                            <button aria-pressed={scope === 'all'} onClick={() => setScope('all')} className={seg(scope === 'all')}>
                                Everyone
                            </button>
                        </div>
                    )}

                    <div className="flex rounded-full border border-line bg-panel p-1" role="group" aria-label="Time range">
                        {RANGES.map((d) => (
                            <button key={d} aria-pressed={days === d} onClick={() => setDays(d)} className={seg(days === d)}>
                                {d}d
                            </button>
                        ))}
                    </div>

                    <Button onClick={() => load()} disabled={loading}>
                        {loading ? 'Refreshing…' : 'Refresh'}
                    </Button>
                </div>
            </header>

            {error && (
                <p role="alert" className="rounded-xl border border-bad bg-panel px-4 py-3 text-sm text-bad">
                    {error}
                </p>
            )}

            {/* Loading placeholder */}
            {!stats && !error && (
                <div className="space-y-4" aria-busy="true">
                    <div className="h-64 animate-pulse rounded-2xl bg-panel" />
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        {[0, 1, 2, 3].map((i) => (
                            <div key={i} className="h-24 animate-pulse rounded-2xl bg-panel" />
                        ))}
                    </div>
                </div>
            )}

            {stats && (
                <>
                    {/* Hero: requests + chart + success ring */}
                    <section className={`${panel} grid gap-8 lg:grid-cols-[1fr_auto] lg:p-7`}>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                                <p className="font-head text-5xl font-bold tracking-tight">{num(stats.total)}</p>
                                <p className={muted}>requests in {days} days</p>
                                {stats.change_pct != null && (
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                            stats.change_pct >= 0 ? 'bg-accent-soft text-accent' : 'border border-bad text-bad'
                                        }`}
                                    >
                                        {stats.change_pct >= 0 ? '+' : ''}
                                        {stats.change_pct}% vs the previous 24h
                                    </span>
                                )}
                            </div>

                            <div className="mt-6 flex h-40 items-end gap-2 sm:gap-3">
                                {stats.by_day.map((d, i) => (
                                    <div key={d.date} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                                        <span className="text-[11px] font-medium text-muted opacity-0 transition-opacity group-hover:opacity-100">
                                            {d.count}
                                        </span>
                                        <div
                                            title={`${d.date}: ${d.count}`}
                                            className={`w-full rounded-t-lg bg-accent transition-opacity ${
                                                i === lastIndex ? '' : 'opacity-40 group-hover:opacity-80'
                                            }`}
                                            style={{ height: `${Math.max(3, (d.count / maxDay) * 100)}%` }}
                                        />
                                        <span className="text-[11px] text-muted">{d.date.slice(5)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex items-center gap-5 border-t border-line pt-6 lg:flex-col lg:justify-center lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                            <Ring value={stats.success_rate} />
                            <p className="text-sm text-muted">
                                {num(stats.ok)} successful
                                <br />
                                {num(stats.errors)} failed
                            </p>
                        </div>
                    </section>

                    {/* Tiles */}
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        {tiles.map((t) => (
                            <div key={t.title} className={panel}>
                                <p className={muted}>{t.title}</p>
                                <p className={`mt-2 font-head text-2xl font-bold ${t.bad ? 'text-bad' : ''}`}>{t.value}</p>
                                <p className="mt-1 text-xs text-muted">{t.note}</p>
                            </div>
                        ))}
                    </div>

                    {/* Endpoints + status */}
                    <div className="grid gap-4 lg:grid-cols-2">
                        <section className={panel}>
                            <h3 className={sectionTitle}>Top endpoints</h3>
                            <ul className="mt-4 space-y-4">
                                {stats.by_path.length === 0 && <li className={muted}>No requests yet.</li>}
                                {stats.by_path.map((p) => (
                                    <li key={p.path}>
                                        <div className="flex justify-between text-sm">
                                            <span className="font-medium">{p.path}</span>
                                            <span className="text-muted">{num(p.count)}</span>
                                        </div>
                                        <div className="mt-1.5 h-2 rounded-full bg-page">
                                            <div className="h-2 rounded-full bg-accent" style={{ width: `${(p.count / maxPath) * 100}%` }} />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>

                        <section className={panel}>
                            <h3 className={sectionTitle}>Status codes</h3>
                            {statusTotal === 0 ? (
                                <p className={`${muted} mt-4`}>None yet.</p>
                            ) : (
                                <>
                                    <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-page">
                                        {Object.entries(stats.by_status).map(([group, count]) => (
                                            <div
                                                key={group}
                                                title={`${group}: ${count}`}
                                                className={tone(group)}
                                                style={{ width: `${(count / statusTotal) * 100}%` }}
                                            />
                                        ))}
                                    </div>
                                    <ul className="mt-5 space-y-3">
                                        {Object.entries(stats.by_status).map(([group, count]) => (
                                            <li key={group} className="flex items-center justify-between text-sm">
                                                <span className="flex items-center gap-2">
                                                    <span className={`h-2.5 w-2.5 rounded-full ${tone(group)}`} aria-hidden="true" />
                                                    {group}
                                                </span>
                                                <span className="text-muted">
                                                    {num(count)} <span className="text-xs">({Math.round((count / statusTotal) * 100)}%)</span>
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                        </section>
                    </div>

                    {/* Recent */}
                    <section className="overflow-hidden rounded-2xl border border-line bg-panel shadow-sm">
                        <div className="flex items-center justify-between gap-3 px-5 pt-5">
                            <h3 className={sectionTitle}>Recent requests</h3>
                            <Button onClick={clearRequests} disabled={clearing || stats.total === 0}>
                                {clearing ? 'Clearing…' : 'Clear'}
                            </Button>
                        </div>

                        <div className="mt-3 overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-page text-xs text-muted">
                                    <tr>
                                        <th className="px-5 py-2.5 font-medium">Time</th>
                                        <th className="px-5 py-2.5 font-medium">Endpoint</th>
                                        <th className="px-5 py-2.5 font-medium">Status</th>
                                        <th className="px-5 py-2.5 font-medium">Response (ms)</th>
                                        {showIp && <th className="px-5 py-2.5 font-medium">Address</th>}
                                        <th className="px-5 py-2.5 font-medium">App</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stats.recent.length === 0 && (
                                        <tr>
                                            <td colSpan={showIp ? 6 : 5} className="px-5 py-10 text-center text-muted">
                                                No requests yet.
                                            </td>
                                        </tr>
                                    )}
                                    {stats.recent.map((r, i) => {
                                        const bad = (r.status ?? 0) >= 400;
                                        return (
                                            <tr key={`${r.at}-${i}`} className="border-t border-line transition-colors hover:bg-page">
                                                <td className="whitespace-nowrap px-5 py-3 text-muted">
                                                    {r.at ? new Date(r.at).toLocaleString() : '-'}
                                                </td>
                                                <td className="px-5 py-3 font-medium">{r.path ?? '-'}</td>
                                                <td className="px-5 py-3">
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                            bad ? 'border border-bad text-bad' : 'bg-accent-soft text-accent'
                                                        }`}
                                                    >
                                                        {r.status ?? '-'}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3 text-muted">{r.ms ?? '-'}</td>
                                                {showIp && <td className="px-5 py-3 text-muted">{r.ip ?? '-'}</td>}
                                                <td className="px-5 py-3 text-muted">{r.app ?? '-'}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}