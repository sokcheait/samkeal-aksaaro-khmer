import { useCallback, useEffect, useState } from 'react';

export interface AuthUser {
    id: number | null;      // null: the shared API key or the admin key from the server's environment
    name: string;
    email: string | null;
    role: 'user' | 'admin';
}

interface Session {
    token: string;
    expiresAt: number;      // milliseconds since 1970
    user: AuthUser;
}

const KEY = 'ocr_session';
const stores = [() => sessionStorage, () => localStorage];
const API = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/+$/, '');

function read(): Session | null {
    for (const get of stores) {
        try {
        const raw = get().getItem(KEY);
        if (!raw) continue;
        const s = JSON.parse(raw) as Session;
        if (s.token && s.expiresAt > Date.now()) return s;
        get().removeItem(KEY);
        } catch { /* storage blocked or damaged: treat as signed out */ }
    }
    return null;
}

/** "Stay signed in" uses localStorage; otherwise the session ends when the tab closes. */
function write(session: Session | null, remember: boolean) {
    for (const get of stores) {
        try { get().removeItem(KEY); } catch { /* ignore */ }
    }
    if (!session) return;
    try {
        (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(session));
    } catch { /* the session then lives in memory only */ }
}

/** Read a JSON answer. Anything else becomes an error that says what really came back. */
async function readJson(r: Response) {
    if ((r.headers.get('content-type') ?? '').includes('application/json')) return r.json();
    const text = (await r.text()).trim();
    if (/^<(!doctype|html)/i.test(text)) {
        throw new Error(`The server returned a web page (HTTP ${r.status}), not the API. This route is not sent to the Python server (check the Vite proxy or vercel.json).`);
    }
    if (!text && r.status >= 500) {
        throw new Error(`The API did not answer (HTTP ${r.status}). Is the Python server running on the port the proxy points to?`);
    }
    throw new Error(`The server returned HTTP ${r.status}: ${text.slice(0, 160) || 'empty answer'}`);
}

export function useAuth() {
    const [session, setSession] = useState<Session | null>(read);
    const [checking, setChecking] = useState(() => read() !== null);
    // The API key of a brand-new account. Kept in memory only: it is shown once, then forgotten.
    const [newKey, setNewKey] = useState<string | null>(null);

    const logout = useCallback(() => {
        write(null, false);
        setSession(null);
        setNewKey(null);
    }, []);

    const clearNewKey = useCallback(() => setNewKey(null), []);

    const login = useCallback(async (
        email: string,
        password: string,
        remember: boolean
    ) => {
        let r: Response;

        try {
            r = await fetch('/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    email: email.trim(),
                    password,
                }),
            });
        } catch {
            throw new Error('Cannot connect to the server. Please try again.');
        }

        const j = await readJson(r);

        if (!r.ok) {
            throw new Error(
                typeof j.detail === 'string'
                    ? j.detail
                    : `Login failed (HTTP ${r.status}).`
            );
        }

        if (!j.token || !j.expires_at || !j.user) {
            throw new Error('Invalid login response from server.');
        }

        const next: Session = {
            token: j.token,
            expiresAt: j.expires_at,
            user: j.user,
        };

        write(next, remember);
        setSession(next);
    }, []);

    /** Create an account and sign in. The new API key goes to `newKey`, and App shows it once. */
    const register = useCallback(async (data: {
        name: string;
        email: string;
        password: string;
    }): Promise<{ apiKey: string | null; finish: () => void }> => {
        let r: Response;

        try {
            r = await fetch('/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    name: data.name.trim(),
                    email: data.email.trim(),
                    password: data.password,
                }),
            });
        } catch {
            throw new Error('Cannot connect to the server. Please try again.');
        }

        const j = await readJson(r);

        if (!r.ok) {
            throw new Error(
                typeof j.detail === 'string'
                    ? j.detail
                    : `Registration failed (HTTP ${r.status}).`
            );
        }

        if (!j.token || !j.expires_at || !j.user) {
            throw new Error('Invalid sign-up response from server.');
        }

        const next: Session = {
            token: j.token,
            expiresAt: j.expires_at,
            user: j.user,
        };

        write(next, false);
        setNewKey(typeof j.api_key === 'string' ? j.api_key : null);
        setSession(next);

        // The key popup lives in App, so Register has nothing to show: finish() does nothing.
        return { apiKey: null, finish: () => {} };
    }, []);

    // A saved session may be stale (user disabled, server secret changed): ask the server once.
    useEffect(() => {
        const saved = read();
        if (!saved) { setChecking(false); return; }
        let live = true;
        fetch('/me', { headers: { Authorization: `Bearer ${saved.token}` } })
        .then(async (r) => {
            if (!live) return;
            if (r.status === 401) { logout(); return; }
            if (r.ok) {
            const j = await readJson(r);
            setSession((s) => (s ? { ...s, user: j.user } : s));
            }
        })
        .catch(() => { /* server unreachable: keep the session, the next request will tell */ })
        .finally(() => { if (live) setChecking(false); });
        return () => { live = false; };
    }, [logout]);

    // sign out when the token expires
    useEffect(() => {
        if (!session) return;
        const wait = Math.min(session.expiresAt - Date.now(), 2 ** 31 - 1);
        const t = setTimeout(logout, Math.max(0, wait));
        return () => clearTimeout(t);
    }, [session, logout]);

    /**
     * Replace the API key of the signed-in user.
     * Returns the new plaintext key so Settings can display it.
     */
    const createKey = useCallback(async (): Promise<string> => {
        if (!session) {
            throw new Error('You are signed out.');
        }

        let r: Response;

        try {
            r = await fetch(`${API}/me/key`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${session.token}`,
                    Accept: 'application/json',
                },
            });
        } catch {
            throw new Error(
                'Cannot connect to the server. Please try again.',
            );
        }

        const j = await readJson(r);

        if (!r.ok) {
            throw new Error(
                typeof j.detail === 'string'
                    ? j.detail
                    : `Could not create a key (HTTP ${r.status}).`,
            );
        }

        if (typeof j.api_key !== 'string') {
            throw new Error(
                'Invalid response from server.',
            );
        }

        // Store in memory for the existing registration popup.
        setNewKey(j.api_key);

        // Return the key to Settings.tsx.
        return j.api_key;
    }, [session]);

    return {
        user: session?.user ?? null,
        token: session?.token ?? null,
        checking,
        login,
        register,
        logout,
        newKey,
        clearNewKey,
        createKey
    };
}