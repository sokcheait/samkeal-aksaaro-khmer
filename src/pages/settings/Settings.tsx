import { useState } from 'react';

import { ENDPOINTS } from '../../endpoints';
import { useAuth } from '../../hooks/useAuth';
import { useCopy } from '../../hooks/util';
import { useT } from '../../hooks/i18n'; // adjust path to your i18n file
import { Badge, Button } from '../../components/ui/primitives';

const API_URL = (
    (import.meta as unknown as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || window.location.origin
).replace(/\/$/, '');

type Lang = 'curl' | 'javascript';

/** Example request. The OCR endpoints take an "image" file and a Bearer token. */
function sample(lang: Lang, method: string, path: string, token: string) {
    const url = `${API_URL}${path}`;
    if (lang === 'curl') {
        return [
            `curl -X ${method} "${url}" \\`,
            `  -H "Authorization: Bearer ${token}" \\`,
            `  -F "image=@photo.jpg"`,
        ].join('\n');
    }
    return [
        `const body = new FormData();`,
        `body.append('image', file);`,
        ``,
        `const token = '${token}';`,
        `const res = await fetch('${url}', {`,
        `    method: '${method}',`,
        `    headers: token ? { Authorization: \`Bearer \${token}\` } : undefined,`,
        `    body,`,
        `});`,
        `const json = await res.json();`,
    ].join('\n');
}

export default function Settings() {
    const t = useT();
    const { user, token } = useAuth();
    const { copied, copy } = useCopy();
    const [lang, setLang] = useState<Lang>('curl');

    if (!user) return null;

    const rows: [string, string][] = [
        [t('settings.name'), user.name],
        [t('settings.email'), user.email ?? '—'],
    ];

    return (
        <div className="space-y-4">
            {/* Page heading */}
            <div>
                <h2 className="font-head text-2xl font-bold">
                    {t('settings.title')}
                </h2>

                <p className="text-sm text-muted">
                    {t('settings.subtitle')}
                </p>
            </div>

            {/* Account */}
            <section className="min-w-0 rounded-2xl border border-line bg-panel">
                <h3 className="border-b border-line px-4 py-3 font-head text-lg font-semibold">
                    {t('settings.account')}
                </h3>

                <dl className="divide-y divide-line">
                    {rows.map(([k, v]) => (
                        <div
                            key={k}
                            className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 px-4 py-3 text-sm"
                        >
                            <dt className="font-code text-xs uppercase tracking-wider text-muted">
                                {k}
                            </dt>

                            <dd className="wrap-break-word font-medium">
                                {v}
                            </dd>
                        </div>
                    ))}

                    <div className="grid grid-cols-[120px_minmax(0,1fr)] items-center gap-3 px-4 py-3 text-sm">
                        <dt className="font-code text-xs uppercase tracking-wider text-muted">
                            {t('settings.role')}
                        </dt>

                        <dd>
                            <Badge>{user.role}</Badge>
                        </dd>
                    </div>
                </dl>
            </section>

            {/* API usage */}
            <section className="min-w-0 rounded-2xl border border-line bg-panel">
                <h3 className="border-b border-line px-4 py-3 font-head text-lg font-semibold">
                    {t('settings.usage.title')}
                </h3>

                <div className="space-y-4 p-4">
                    <div className="flex gap-2">
                        {(['curl', 'javascript'] as const).map((l) => (
                            <Button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
                                    className={`h-7 text-xs ${lang === l ? 'border-accent text-accent' : ''}`}>
                                {l === 'curl' ? 'cURL' : 'JavaScript'}
                            </Button>
                        ))}
                    </div>

                    {ENDPOINTS.map((ep) => (
                        <div key={ep.id} className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <p className="font-code text-xs uppercase tracking-wider text-muted">
                                    {ep.id}
                                </p>

                                <Button
                                    // copies the example with your real token
                                    onClick={() =>
                                        copy(
                                            sample(lang, ep.method, ep.path, token || 'YOUR_ACCESS_TOKEN'),
                                            'curl-' + ep.id,
                                        )
                                    }
                                    className="h-7 text-xs"
                                >
                                    {copied === 'curl-' + ep.id
                                        ? t('settings.session.copied')
                                        : t('settings.session.copy')}
                                </Button>
                            </div>

                            <pre className="overflow-auto rounded-lg border border-line bg-page p-4 font-code text-[13px] leading-relaxed">
                                {sample(lang, ep.method, ep.path, 'YOUR_ACCESS_TOKEN')}
                            </pre>
                        </div>
                    ))}

                    <p className="text-xs text-muted">
                        {t('settings.usage.note')}
                    </p>
                </div>
            </section>
        </div>
    );
}