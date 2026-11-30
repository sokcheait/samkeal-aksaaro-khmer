import { useState, type FormEvent } from 'react';
import { useT } from '../../hooks/i18n';
import AuthLayout from '../../layouts/AuthLayout';
import AuthCard from '../../layouts/AuthCard';

interface Props {
    onLogin: (email: string, password: string, remember: boolean) => Promise<void>;
}

export default function Login({ onLogin }: Props) {
    const t = useT();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [show, setShow] = useState(false);
    const [remember, setRemember] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    console.log('API =', import.meta.env.VITE_API_URL);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (busy) return;
        if (!email.trim() || !password) { setError(t('login.missing')); return; }
        setBusy(true);
        setError('');
        try {
            await onLogin(email, password, remember);
        } catch (err) {
            // messages from the server are in English
            setError(err instanceof Error ? err.message : t('login.failed'));
            setPassword('');
        } finally {
            setBusy(false);
        }
    };

    const input = 'w-full rounded-xl border border-line bg-page px-3.5 py-2 text-sm shadow-sm transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20';
    const label = 'text-xs font-medium uppercase tracking-wider text-muted';
    const primaryBtn = 'rounded-xl bg-accent px-4 py-2.5 font-semibold text-white shadow-lg shadow-accent/25 transition hover:-translate-y-0.5 hover:opacity-95 active:translate-y-0 disabled:translate-y-0 disabled:opacity-60';

    return (
        <div className="flex min-h-dvh flex-col">
            <AuthLayout />

            <main className="grid flex-1 place-items-center p-3 md:p-4">
                <AuthCard headline="login.headline" intro="login.intro">
                    <form onSubmit={submit} noValidate className="space-y-3">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight">{t('login.title')}</h2>
                            <p className="mt-1 text-sm text-muted">{t('login.subtitle')}</p>
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="login-email" className={label}>{t('login.email')}</label>
                            <input id="login-email" type="email" autoComplete="username" autoFocus value={email}
                                   onChange={(e) => setEmail(e.target.value)} className={input} />
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="login-password" className={label}>{t('login.password')}</label>
                            <div className="relative">
                                <input id="login-password" type={show ? 'text' : 'password'} autoComplete="current-password"
                                       value={password} onChange={(e) => setPassword(e.target.value)} className={input + ' pr-20'} />
                                <button type="button" onClick={() => setShow((s) => !s)}
                                        className="absolute inset-y-1.5 right-1.5 rounded-lg px-3 text-xs font-medium text-muted transition hover:bg-panel hover:text-accent">
                                    {show ? t('login.hide') : t('login.show')}
                                </button>
                            </div>
                        </div>

                        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
                            <input type="checkbox" className="size-4 accent-accent" checked={remember}
                                   onChange={(e) => setRemember(e.target.checked)} />
                            {t('login.remember')}
                        </label>

                        {error && (
                            <p role="alert" className="rounded-xl border border-bad/30 bg-err-bg px-3.5 py-2.5 text-sm text-bad">
                                {error}
                            </p>
                        )}

                        <button type="submit" disabled={busy}
                                className={`flex w-full items-center justify-center gap-2 ${primaryBtn}`}>
                            {busy && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
                            {busy ? t('login.busy') : t('login.submit')}
                        </button>

                        <div className="flex items-center gap-3 text-xs text-muted" aria-hidden="true">
                            <span className="h-px flex-1 bg-line" />{t('login.noAccount')}<span className="h-px flex-1 bg-line" />
                        </div>
                        <a href="sign-up"
                           className="block w-full rounded-xl border border-line px-4 py-2.5 text-center text-sm font-semibold transition hover:border-accent hover:text-accent">
                            {t('login.register')}
                        </a>
                    </form>
                </AuthCard>
            </main>
        </div>
    );
}