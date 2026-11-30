import { useEffect, useState } from 'react';

export function usePathname() {
    const [p, setP] = useState(location.pathname);
    useEffect(() => {
        const sync = () => setP(location.pathname);
        window.addEventListener('popstate', sync);
        return () => window.removeEventListener('popstate', sync);
    }, []);
    return p.replace(/\/+$/, '') || '/';
}