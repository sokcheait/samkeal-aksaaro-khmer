import { useState } from 'react';

import { ENDPOINTS } from '../../endpoints';
import { useAuth } from '../../hooks/useAuth';
import { useCopy, curlSample } from '../../hooks/util';
import { useT } from '../../hooks/i18n'; // adjust path to your i18n file
import { Badge, Button } from '../../components/ui/primitives';

const mask = (t: string) =>
    t.length > 12
        ? `${t.slice(0, 6)}${'•'.repeat(24)}${t.slice(-4)}`
        : '•'.repeat(t.length);

export default function Settings() {
    const t = useT();
    const { user, token, createKey } = useAuth();
    const { copied, copy } = useCopy();

    const [show, setShow] = useState(false);

    // API key confirmation
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');

    // Newly generated API key modal
    const [newKey, setNewKey] = useState('');
    const [keyModalOpen, setKeyModalOpen] = useState(false);
    const [keyCopied, setKeyCopied] = useState(false);

    if (!user) return null;

    const rows: [string, string][] = [
        [t('settings.name'), user.name],
        [t('settings.email'), user.email ?? '—'],
    ];

    const onCreate = async () => {
        setBusy(true);
        setErr('');

        try {
            // createKey now returns Promise<string>.
            const key = await createKey();

            setNewKey(key);
            setKeyCopied(false);
            setConfirming(false);
            setKeyModalOpen(true);
        } catch (e) {
            setErr(
                e instanceof Error
                    ? e.message
                    : t('settings.key.errCreate'),
            );
        } finally {
            setBusy(false);
        }
    };

    const onCopyNewKey = async () => {
        if (!newKey) return;

        try {
            await copy(newKey, 'new-api-key');
            setKeyCopied(true);
        } catch {
            setErr(t('settings.key.errCopy'));
        }
    };

    const onDownloadKey = () => {
        if (!newKey) return;

        const data = {
            api_key: newKey,
            created_at: new Date().toISOString(),
            header: 'X-API-Key',
        };

        const blob = new Blob(
            [JSON.stringify(data, null, 2)],
            { type: 'application/json' },
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = 'khmer-ocr-api-key.json';

        document.body.appendChild(link);
        link.click();
        link.remove();

        // Allow the browser to start the download first.
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const onCloseKeyModal = () => {
        setKeyModalOpen(false);
        setNewKey('');
        setKeyCopied(false);
        setErr('');
    };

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

            {/* API key */}
            <section className="min-w-0 rounded-2xl border border-line bg-panel">
                <div className="border-b border-line px-4 py-3">
                    <h3 className="font-head text-lg font-semibold">
                        {t('settings.key.title')}
                    </h3>

                    <p className="text-xs text-muted">
                        {t('settings.key.hint')}
                    </p>
                </div>

                <div className="space-y-3 p-4">
                    {user.id === null ? (
                        <p className="text-sm text-muted">
                            {t('settings.key.serverManaged')}
                        </p>
                    ) : !confirming ? (
                        <Button onClick={() => setConfirming(true)}>
                            {t('settings.key.create')}
                        </Button>
                    ) : (
                        <>
                            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                                <p className="text-sm font-semibold text-amber-600">
                                    {t('settings.key.confirmTitle')}
                                </p>

                                <p className="mt-1 text-xs text-muted">
                                    {t('settings.key.confirmText')}
                                </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <Button
                                    onClick={onCreate}
                                    disabled={busy}
                                >
                                    {busy
                                        ? t('settings.key.creating')
                                        : t('settings.key.replace')}
                                </Button>

                                <Button
                                    onClick={() => {
                                        setConfirming(false);
                                        setErr('');
                                    }}
                                    disabled={busy}
                                >
                                    {t('settings.key.cancel')}
                                </Button>
                            </div>
                        </>
                    )}

                    {err && (
                        <p role="alert" className="text-sm text-bad">
                            {err}
                        </p>
                    )}
                </div>
            </section>

            {/* New API key modal */}
            {keyModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
                    onClick={onCloseKeyModal}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="api-key-modal-title"
                        className="w-full max-w-lg rounded-2xl border border-line bg-panel p-5 shadow-2xl sm:p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal header */}
                        <div className="mb-5 flex items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="24"
                                    height="24"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
                                    <path d="m9 12 2 2 4-4" />
                                </svg>
                            </div>

                            <div className="min-w-0 flex-1">
                                <h3
                                    id="api-key-modal-title"
                                    className="font-head text-xl font-bold"
                                >
                                    {t('settings.modal.title')}
                                </h3>

                                <p className="mt-1 text-sm text-muted">
                                    {t('settings.modal.subtitle')}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={onCloseKeyModal}
                                aria-label={t('settings.modal.close')}
                                className="rounded-lg p-2 text-muted transition hover:bg-page hover:text-foreground"
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M18 6 6 18" />
                                    <path d="m6 6 12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Warning */}
                        <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                            <div className="flex items-start gap-2">
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="mt-0.5 shrink-0 text-amber-600"
                                >
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M12 8v4" />
                                    <path d="M12 16h.01" />
                                </svg>

                                <div>
                                    <p className="text-sm font-semibold text-amber-600">
                                        {t('settings.modal.warnTitle')}
                                    </p>

                                    <p className="mt-1 text-xs text-muted">
                                        {t('settings.modal.warnText')}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* API key display */}
                        <div className="mb-5 space-y-2">
                            <label
                                htmlFor="new-api-key"
                                className="text-xs font-semibold uppercase tracking-wider text-muted"
                            >
                                {t('settings.modal.yourKey')}
                            </label>

                            <div className="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-page p-3">
                                <code
                                    id="new-api-key"
                                    className="min-w-0 flex-1 break-all font-code text-sm"
                                >
                                    {newKey}
                                </code>

                                <button
                                    type="button"
                                    onClick={onCopyNewKey}
                                    className="shrink-0 rounded-lg border border-line px-3 py-2 text-xs font-semibold transition hover:bg-panel"
                                >
                                    {keyCopied
                                        ? t('settings.modal.copied')
                                        : t('settings.modal.copy')}
                                </button>
                            </div>
                        </div>

                        {/* Modal actions */}
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <Button
                                onClick={onCopyNewKey}
                                className="flex-1"
                            >
                                {keyCopied
                                    ? t('settings.modal.copiedClipboard')
                                    : t('settings.modal.copyKey')}
                            </Button>

                            <Button
                                onClick={onDownloadKey}
                                className="flex-1"
                            >
                                {t('settings.modal.download')}
                            </Button>
                        </div>

                        <button
                            type="button"
                            onClick={onCloseKeyModal}
                            className="mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-medium text-muted transition hover:bg-page hover:text-foreground"
                        >
                            {t('settings.modal.done')}
                        </button>
                    </div>
                </div>
            )}

            {/* API usage */}
            <section className="min-w-0 rounded-2xl border border-line bg-panel">
                <h3 className="border-b border-line px-4 py-3 font-head text-lg font-semibold">
                    {t('settings.usage.title')}
                </h3>

                <div className="space-y-4 p-4">
                    {ENDPOINTS.map((ep) => (
                        <div key={ep.id} className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <p className="font-code text-xs uppercase tracking-wider text-muted">
                                    {ep.id}
                                </p>

                                <Button
                                    onClick={() =>
                                        copy(
                                            curlSample(ep),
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
                                {curlSample(ep)}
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