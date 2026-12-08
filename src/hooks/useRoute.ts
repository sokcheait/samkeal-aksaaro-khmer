import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ENDPOINTS } from '../endpoints';
import type { RouteId } from '../types';

const VALID = new Set<string>(['dashboard', ...ENDPOINTS.map((e) => e.id)]);

/** Current page id, derived from the router location. */
export function useRoute(): RouteId {
    const p = useLocation().pathname.replace(/^\/+|\/+$/g, '');
    return (VALID.has(p) ? p : 'dashboard') as RouteId;
}

/** Replacement for the old `navigate(id)`: const go = useGo(); go('users'); */
export function useGo() {
    const navigate = useNavigate();
    const route = useRoute();
    return useCallback(
        (id: RouteId) => {
            if (route !== id) navigate('/' + id);
        },
        [navigate, route]
    );
}