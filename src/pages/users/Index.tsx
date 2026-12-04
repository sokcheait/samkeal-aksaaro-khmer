import { useEffect, useState } from 'react';

type Api = (path: string, init?: RequestInit) => Promise<any>;

interface UserRow {
    id: number;
    name: string;
    email: string;
    role: 'user' | 'admin';
    is_active: boolean;
    is_verified: boolean;
    created_at: string;
    last_login_at: string | null;
}

interface UserList {
    items: UserRow[];
    total: number;
    limit: number;
    offset: number;
}

interface Props {
    /** `api` from useAuth(): adds the token, refreshes it, throws readable errors. */
    api: Api;
    /** The signed-in admin's id. The server does not let admins change themselves. */
    currentUserId: number | null;
    pageSize?: number;
}

const card = 'rounded-2xl border border-line bg-panel';
const th = 'px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted';
const td = 'px-4 py-3 text-sm';
const smallBtn = 'rounded-lg border border-line px-3 py-1.5 text-xs font-medium transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50';

function formatDate(value: string | null): string {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
}

export default function Index({ api, currentUserId, pageSize = 20 }: Props) {
    const [rows, setRows] = useState<UserRow[]>([]);
    const [total, setTotal] = useState(0);
    const [offset, setOffset] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [busyId, setBusyId] = useState<number | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let live = true;
        setLoading(true);
        setError('');
        api(`/api/users?limit=${pageSize}&offset=${offset}`)
            .then((j: UserList) => {
                if (!live) return;
                setRows(j.items);
                setTotal(j.total);
            })
            .catch((e) => {
                if (live) setError(e instanceof Error ? e.message : 'Could not load users.');
            })
            .finally(() => { if (live) setLoading(false); });
        return () => { live = false; };
    }, [api, pageSize, offset, reloadKey]);

    const update = async (u: UserRow, changes: Partial<Pick<UserRow, 'role' | 'is_active'>>) => {
        setBusyId(u.id);
        setError('');
        try {
            const saved: UserRow = await api(`/api/users/${u.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(changes),
            });
            setRows((rs) => rs.map((r) => (r.id === saved.id ? saved : r)));
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not update the user.');
        } finally {
            setBusyId(null);
        }
    };

    const toggleActive = (u: UserRow) => {
        if (u.is_active && !window.confirm(`Disable ${u.email}? They will be signed out on every device.`)) return;
        void update(u, { is_active: !u.is_active });
    };

    const from = total === 0 ? 0 : offset + 1;
    const to = offset + rows.length;
    const hasPrev = offset > 0;
    const hasNext = offset + pageSize < total;

    return (
        <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="font-head text-2xl font-bold">Users</h1>
                    <p className="mt-1 text-sm text-muted">
                        {loading ? 'Loading…' : `Showing ${from}–${to} of ${total}`}
                    </p>
                </div>
                <button type="button" onClick={() => setReloadKey((k) => k + 1)} disabled={loading} className={smallBtn}>
                    Refresh
                </button>
            </div>

            {error && (
                <p role="alert" className="mt-4 rounded-xl border border-bad/30 bg-err-bg px-3.5 py-2.5 text-sm text-bad">
                    {error}
                </p>
            )}

            <div className={`${card} mt-5 overflow-x-auto`}>
                <table className="min-w-full divide-y divide-line">
                    <thead>
                        <tr>
                            <th className={th}>ID</th>
                            <th className={th}>Name</th>
                            <th className={th}>Email</th>
                            <th className={th}>Role</th>
                            <th className={th}>Status</th>
                            <th className={th}>Created</th>
                            <th className={th}>Last login</th>
                            <th className={th}>Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                        {rows.map((u) => {
                            const self = u.id === currentUserId;
                            const busy = busyId === u.id;
                            return (
                                <tr key={u.id} className={u.is_active ? '' : 'opacity-60'}>
                                    <td className={`${td} font-code text-muted`}>{u.id}</td>
                                    <td className={`${td} font-medium`}>
                                        {u.name}
                                        {self && <span className="ml-2 rounded-md bg-accent/10 px-1.5 py-0.5 text-xs text-accent">you</span>}
                                    </td>
                                    <td className={td}>
                                        {u.email}
                                        {!u.is_verified && <span className="ml-2 text-xs text-muted">(unverified)</span>}
                                    </td>
                                    <td className={td}>
                                        <select
                                            value={u.role}
                                            disabled={self || busy}
                                            aria-label={`Role of ${u.email}`}
                                            onChange={(e) => void update(u, { role: e.target.value as UserRow['role'] })}
                                            className="rounded-lg border border-line bg-page px-2 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <option value="user">user</option>
                                            <option value="admin">admin</option>
                                        </select>
                                    </td>
                                    <td className={td}>
                                        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                                            u.is_active ? 'bg-emerald-500/10 text-emerald-600' : 'bg-bad/10 text-bad'}`}>
                                            {u.is_active ? 'Active' : 'Disabled'}
                                        </span>
                                    </td>
                                    <td className={`${td} text-muted`}>{formatDate(u.created_at)}</td>
                                    <td className={`${td} text-muted`}>{formatDate(u.last_login_at)}</td>
                                    <td className={td}>
                                        <button type="button" onClick={() => toggleActive(u)} disabled={self || busy} className={smallBtn}>
                                            {busy ? '…' : u.is_active ? 'Disable' : 'Enable'}
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}

                        {!loading && rows.length === 0 && !error && (
                            <tr>
                                <td colSpan={8} className="px-4 py-10 text-center text-sm text-muted">No users found.</td>
                            </tr>
                        )}
                        {loading && rows.length === 0 && (
                            <tr>
                                <td colSpan={8} className="px-4 py-10 text-center text-sm text-muted">Loading…</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="mt-4 flex items-center justify-between">
                <button type="button" disabled={!hasPrev || loading}
                        onClick={() => setOffset((o) => Math.max(0, o - pageSize))} className={smallBtn}>
                    ← Previous
                </button>
                <span className="text-sm text-muted">
                    Page {Math.floor(offset / pageSize) + 1} of {Math.max(1, Math.ceil(total / pageSize))}
                </span>
                <button type="button" disabled={!hasNext || loading}
                        onClick={() => setOffset((o) => o + pageSize)} className={smallBtn}>
                    Next →
                </button>
            </div>
        </section>
    );
}