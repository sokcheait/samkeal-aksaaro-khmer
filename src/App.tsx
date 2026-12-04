import { useEffect, useState } from 'react';
import { ENDPOINTS } from './endpoints';
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import { useAuth } from './hooks/useAuth';
import { useRoute } from './hooks/useRoute';
import { useCopy, useStyle } from './hooks/util';
import MainLayout from './layouts/MainLayout';
import AppRoutes from './routes/AppRoutes';
import { Button } from './components/ui/primitives';
import Loading from './components/ui/Loading';

const AUTH_PAGES = ['/sign-in', '/sign-up'];
const norm = (p: string) => p.replace(/\/+$/, '') || '/';   // '' becomes '/'

export default function App() {
    const auth = useAuth();
    const route = useRoute();
    const { copied, copy } = useCopy();
    const [style, setStyle] = useStyle();

    const [path, setPath] = useState(location.pathname);

    // keep `path` in sync with back/forward and with go() below
    useEffect(() => {
        const sync = () => setPath(location.pathname);
        window.addEventListener('popstate', sync);
        return () => window.removeEventListener('popstate', sync);
    }, []);

    useEffect(() => {
        if (auth.checking) return;
        const pages = ['/dashboard','users', ...ENDPOINTS.map((e) => '/' + e.id)];
        const go = (url: string) => {
            window.history.replaceState(null, '', url);
            window.dispatchEvent(new PopStateEvent('popstate'));   // updates useRoute and `path`
        };
        const here = norm(location.pathname);
        const isAuthPage = AUTH_PAGES.includes(here);

        if (!auth.user && here !== '/' && !isAuthPage) {
            go('/sign-in' + (pages.includes(here) ? '?next=' + encodeURIComponent(here) : ''));
        } else if (auth.user && (isAuthPage || here === '/')) {
            const next = new URLSearchParams(location.search).get('next') ?? '';
            go(pages.includes(next) ? next : '/dashboard');
        }
    }, [auth.user, auth.checking]);

    // if (auth.checking) return <Loading fullscreen label="Checking your session…" />;

    if (!auth.user) {
        const here = norm(path);
        if (here === '/sign-up') return <Register onRegister={auth.register} />;
        if (here === '/sign-in') return <Login onLogin={auth.login} />;
        return <Home />;
    }

    // saves the new API key as a JSON file (plain function, not a hook, so it is fine after the early returns)
    const downloadKey = () => {
        if (!auth.newKey) return;
        const data = {
            api_key: auth.newKey,
            email: auth.user?.email ?? null,
            created_at: new Date().toISOString(),
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'khmer-ocr-api-key.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    return (
        <MainLayout user={auth.user} onLogout={auth.logout}>
            <AppRoutes user={auth.user} api={auth.api} />
            {auth.newKey && (
                <div role="dialog" aria-modal="true" aria-labelledby="api-key-title"
                    className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
                    <div className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-panel p-6 shadow-lg">
                        <h2 id="api-key-title" className="text-lg font-bold">Your API key</h2>
                        <p className="text-sm text-muted">
                            Copy or download it now. It is shown only once. Anyone with this key can use your account.
                        </p>
                        <code className="block break-all rounded-lg bg-page p-3 text-sm">{auth.newKey}</code>
                        <div className="flex flex-wrap justify-end gap-2">
                            <Button onClick={() => copy(auth.newKey!, 'api-key')}>
                                {copied === 'api-key' ? 'Copied' : 'Copy'}
                            </Button>
                            <Button onClick={downloadKey}>Download JSON</Button>
                            <Button onClick={auth.clearNewKey}>Done</Button>
                        </div>
                    </div>
                </div>
            )}
        </MainLayout>
    );
}