import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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

    // pathname is already without the basename: '/react-tsx/sign-in' -> '/sign-in'
    const { pathname, search } = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
        if (auth.checking) return;
        const pages = ['/dashboard', '/users', ...ENDPOINTS.map((e) => '/' + e.id)];
        const here = norm(pathname);
        const isAuthPage = AUTH_PAGES.includes(here);

        if (!auth.user && here !== '/' && !isAuthPage) {
            navigate(
                '/sign-in' + (pages.includes(here) ? '?next=' + encodeURIComponent(here) : ''),
                { replace: true }
            );
        } else if (auth.user && (isAuthPage || here === '/')) {
            const next = new URLSearchParams(search).get('next') ?? '';
            navigate(pages.includes(next) ? next : '/dashboard', { replace: true });
        }
    }, [auth.user, auth.checking, pathname, search, navigate]);

    // if (auth.checking) return <Loading fullscreen label="Checking your session…" />;

    if (!auth.user) {
        const here = norm(pathname);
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
        </MainLayout>
    );
}