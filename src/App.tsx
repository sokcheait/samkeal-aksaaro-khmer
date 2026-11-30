import { useEffect, useState } from 'react';
import { ENDPOINTS } from './endpoints';
import type { EndpointId } from './types';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import { useAuth } from './hooks/useAuth';
import { useRoute } from './hooks/useRoute';
import { useCopy, useStyle } from './hooks/util';
import MainLayout from './layouts/MainLayout';
import AppRoutes from './routes/AppRoutes'
import { Badge, Button } from './components/ui/primitives'
import Loading from './components/ui/Loading';

export default function App() {
    const auth = useAuth();
    const route = useRoute();
    const { copied, copy } = useCopy();
    const [style, setStyle] = useStyle();

    const [path, setPath] = useState(location.pathname);

    useEffect(() => {
        if (auth.checking) return;
        const pages = ['/dashboard', ...ENDPOINTS.map((e) => '/' + e.id)];
        const authPages = ['/signin','/sign-up'];
        const go = (url: string) => {
            window.history.replaceState(null, '', url);
            window.dispatchEvent(new PopStateEvent('popstate')); // tell useRoute (and `path` above)
        };
        const here = location.pathname.replace(/\/+$/, '');
        if (!auth.user && !authPages.includes(here)) {
            go('/signin' + (pages.includes(here) && here !== '/dashboard' ? '?next=' + encodeURIComponent(here) : ''));
        } else if (auth.user && authPages.includes(here)) {
            const next = new URLSearchParams(location.search).get('next') ?? '';
            go(pages.includes(next) ? next : '/dashboard');
        }
    }, [auth.user, auth.checking]);

    if (auth.checking) return <Loading fullscreen label="Checking your session…" />;
    if (!auth.user) {
        return path.replace(/\/+$/, '') === '/signin'
            ? <Login onLogin={auth.login} />
            : <Register onRegister={auth.register} />;
    }

    return (
        <MainLayout user={auth.user} onLogout={auth.logout}>
            <AppRoutes />
            {auth.newKey && (
                <div role="dialog" aria-modal="true"
                    className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
                    <div className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-panel p-6 shadow-lg">
                        <h2 className="text-lg font-bold">Your API key</h2>
                        <p className="text-sm text-muted">
                            Copy it now. It is shown only once.
                        </p>
                        <code className="block break-all rounded-lg bg-page p-3 text-sm">{auth.newKey}</code>
                        <div className="flex justify-end gap-2">
                            <Button onClick={() => copy(auth.newKey!, 'api-key')}>
                                {copied === 'api-key' ? 'Copied' : 'Copy'}
                            </Button>
                            <Button onClick={auth.clearNewKey}>Done</Button>
                        </div>
                    </div>
                </div>
            )}
        </MainLayout>
    );
}