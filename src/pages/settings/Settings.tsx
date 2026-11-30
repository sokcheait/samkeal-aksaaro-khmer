import { useState } from 'react';
import { ENDPOINTS } from '../../endpoints';
import { useAuth } from '../../hooks/useAuth';
import { useCopy, curlSample } from '../../hooks/util';
import { Badge, Button } from '../../components/ui/primitives';

const mask = (t: string) => (t.length > 12 ? `${t.slice(0, 6)}${'•'.repeat(24)}${t.slice(-4)}` : '•'.repeat(t.length));

export default function Settings() {
    const { user, token } = useAuth();
    const { copied, copy } = useCopy();
    const [show, setShow] = useState(false);

    if (!user) return null;

    const rows: [string, string][] = [
        ['Name', user.name],
        ['Email', user.email ?? '—'],
    ];

    return (
        <div className="space-y-4">
            <div>
                <h2 className="font-head text-2xl font-bold">Settings</h2>
                <p className="text-sm text-muted">Your account and the credentials used to call the API.</p>
            </div>

            {/* Account */}
            <section className="min-w-0 rounded-2xl border border-line bg-panel">
                <h3 className="border-b border-line px-4 py-3 font-head text-lg font-semibold">Account</h3>
                <dl className="divide-y divide-line">
                    {rows.map(([k, v]) => (
                        <div key={k} className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 px-4 py-3 text-sm">
                            <dt className="font-code text-xs uppercase tracking-wider text-muted">{k}</dt>
                            <dd className="wrap-break-word font-medium">{v}</dd>
                        </div>
                    ))}
                    <div className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3 px-4 py-3 text-sm">
                        <dt className="font-code text-xs uppercase tracking-wider text-muted">Role</dt>
                        <dd><Badge>{user.role}</Badge></dd>
                    </div>
                </dl>
            </section>

            {/* Key / token */}
            <section className="min-w-0 rounded-2xl border border-line bg-panel">
                <div className="border-b border-line px-4 py-3">
                    <h3 className="font-head text-lg font-semibold">Session token</h3>
                    <p className="text-xs text-muted">
                        Valid for this sign-in only. Your permanent API key was shown once when the account was created
                        and cannot be shown again.
                    </p>
                </div>

                <div className="space-y-3 p-4">
                    {token ? (
                        <>
                            <code className="block select-all break-all rounded-lg border border-line bg-page p-3 font-code text-[13px]">
                                {show ? token : mask(token)}
                            </code>
                            <div className="flex flex-wrap gap-2">
                                <Button onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'}</Button>
                                <Button onClick={() => copy(token, 'token')}>
                                    {copied === 'token' ? 'Copied' : 'Copy'}
                                </Button>
                            </div>
                            <p className="text-xs text-muted">Treat this like a password. Anyone with it can act as you.</p>
                        </>
                    ) : (
                        <p className="text-sm text-muted">No active session token.</p>
                    )}
                </div>
            </section>

            {/* Usage */}
            <section className="min-w-0 rounded-2xl border border-line bg-panel">
                <h3 className="border-b border-line px-4 py-3 font-head text-lg font-semibold">API usage</h3>
                <div className="space-y-4 p-4">
                    {ENDPOINTS.map((ep) => (
                        <div key={ep.id} className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <p className="font-code text-xs uppercase tracking-wider text-muted">{ep.id}</p>
                                <Button onClick={() => copy(curlSample(ep), 'curl-' + ep.id)} className="h-7 text-xs">
                                    {copied === 'curl-' + ep.id ? 'Copied' : 'Copy'}
                                </Button>
                            </div>
                            <pre className="overflow-auto rounded-lg border border-line bg-page p-4 font-code text-[13px] leading-relaxed">
                                {curlSample(ep)}
                            </pre>
                        </div>
                    ))}
                    <p className="text-xs text-muted">Replace YOUR_TOKEN with your API key.</p>
                </div>
            </section>
        </div>
    );
}