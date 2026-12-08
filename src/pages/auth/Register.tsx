import { useState, type FormEvent } from 'react';
import { useT } from '../../hooks/i18n';
import AuthLayout from '../../layouts/AuthLayout';
import AuthCard from '../../layouts/AuthCard';
import { Link } from 'react-router-dom';

interface Created {
    apiKey: string | null;
    finish: () => void;
}

interface Props {
    onRegister: (data: { name: string; email: string; password: string }) => Promise<Created>;
}

export default function Register({ onRegister }: Props) {
    const t = useT();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [show, setShow] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [created, setCreated] = useState<Created | null>(null);   // set when the API key must be shown first
    const [copied, setCopied] = useState(false);

    const copyKey = async () => {
        try {
            await navigator.clipboard.writeText(created?.apiKey ?? '');
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch { /* the key can still be selected and copied by hand */ }
    };

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (busy) return;

        if (!name.trim() || !email.trim() || !password) { setError(t('register.errMissing')); return; }
        if (!/\S+@\S+\.\S+/.test(email)) { setError(t('register.errEmail')); return; }
        if (password.length < 8) { setError(t('register.errShort')); return; }
        if (password !== confirm) { setError(t('register.mismatch')); return; }

        setBusy(true);
        setError('');
        try {
            const result = await onRegister({ name: name.trim(), email: email.trim(), password });
            if (result.apiKey) setCreated(result);   // show the key once, then "Continue" signs in
            else result.finish();
        } catch (err) {
            // messages from the server are in English
            setError(err instanceof Error ? err.message : t('register.errFailed'));
            setPassword('');
            setConfirm('');
        } finally {
            setBusy(false);
        }
    };

    const input = 'w-full rounded-xl border border-line bg-page px-3.5 py-2 text-sm shadow-sm transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20';
    const label = 'text-xs font-medium uppercase tracking-wider text-muted';
    const primaryBtn = 'rounded-xl bg-accent px-4 py-2.5 font-semibold text-white shadow-lg shadow-accent/25 transition hover:-translate-y-0.5 hover:opacity-95 active:translate-y-0 disabled:translate-y-0 disabled:opacity-60';
    const mismatch = confirm.length > 0 && password !== confirm;

    return (
        <div className="flex min-h-dvh flex-col">
            <AuthLayout />

            <main className="grid flex-1 place-items-center p-3 md:p-4">
                <AuthCard headline="register.headline" intro="register.intro">
                    {created ? (
                        <div className="space-y-4">
                            <h2 className="text-2xl font-bold tracking-tight">{t('register.done.title')}</h2>
                            <p className="text-sm text-muted">{t('register.done.text')}</p>
                            <code className="block break-all rounded-xl border border-dashed border-accent/50 bg-page px-3.5 py-3 font-code text-sm">
                                {created.apiKey}
                            </code>
                            <div className="flex gap-2">
                                <button type="button" onClick={copyKey}
                                        className="rounded-xl border border-line px-4 py-2.5 text-sm font-medium transition hover:border-accent hover:text-accent">
                                    {copied ? t('register.done.copied') : t('register.done.copy')}
                                </button>
                                <button type="button" onClick={created.finish} className={`flex-1 ${primaryBtn}`}>
                                    {t('register.done.continue')}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={submit} noValidate className="space-y-4">
                            <div>
                                <h2 className="text-2xl font-bold tracking-tight">{t('register.title')}</h2>
                                <p className="mt-1 text-sm text-muted">{t('register.subtitle')}</p>
                            </div>

                            <div className="space-y-1.5">
                                <label htmlFor="reg-name" className={label}>{t('register.name')}</label>
                                <input id="reg-name" type="text" autoComplete="name" autoFocus value={name}
                                       onChange={(e) => setName(e.target.value)} className={input} />
                            </div>

                            <div className="space-y-1.5">
                                <label htmlFor="reg-email" className={label}>{t('register.email')}</label>
                                <input id="reg-email" type="email" autoComplete="username" value={email}
                                       onChange={(e) => setEmail(e.target.value)} className={input} />
                            </div>

                            <div className="space-y-1.5">
                                <label htmlFor="reg-password" className={label}>{t('register.password')}</label>
                                <div className="flex gap-2">
                                    <input id="reg-password" type={show ? 'text' : 'password'} autoComplete="new-password"
                                           placeholder={t('register.passwordHint')} value={password}
                                           onChange={(e) => setPassword(e.target.value)} className={input} />
                                    <button type="button" onClick={() => setShow((s) => !s)}
                                            className="rounded-xl border border-line px-3 text-sm text-muted transition hover:border-accent hover:text-accent">
                                        {show ? t('register.hide') : t('register.show')}
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label htmlFor="reg-confirm" className={label}>{t('register.confirm')}</label>
                                <input id="reg-confirm" type={show ? 'text' : 'password'} autoComplete="new-password" value={confirm}
                                       onChange={(e) => setConfirm(e.target.value)}
                                       className={input + (mismatch ? ' border-bad focus:border-bad focus:ring-bad/20' : '')} />
                                {mismatch && <p className="text-xs text-bad">{t('register.mismatch')}</p>}
                            </div>

                            {error && (
                                <p role="alert" className="rounded-xl border border-bad/30 bg-err-bg px-3.5 py-2.5 text-sm text-bad">
                                    {error}
                                </p>
                            )}

                            <button type="submit" disabled={busy} className={`w-full ${primaryBtn}`}>
                                {busy ? t('register.busy') : t('register.submit')}
                            </button>

                            <p className="text-center text-sm text-muted">
                                {t('register.haveAccount')}{' '}
                                <Link to="/signin" className="font-medium text-accent hover:underline">{t('register.signIn')}</Link>
                            </p>
                        </form>
                    )}
                </AuthCard>
            </main>
        </div>
    );
}