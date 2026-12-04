import { useCallback, useEffect, useRef, useState } from 'react';

export interface AuthUser {
    id: number | null;
    name: string;
    email: string | null;
    role: 'user' | 'admin';
}

interface Session {
    accessToken: string;    // short-lived JWT (15 min), sent on every request
    refreshToken: string;   // opaque, rotated each time it is used
    expiresAt: number;      // milliseconds since 1970: when the access token expires
    user: AuthUser;
}

const KEY = 'ocr_session';
const SKEW = 30_000;        // refresh 30 s before the access token expires
const stores = [() => sessionStorage, () => localStorage];
const API = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/+$/, '');

// ---------------- storage ----------------
function read(): Session | null {
    for (const get of stores) {
        try {
            const raw = get().getItem(KEY);
            if (!raw) continue;
            const s = JSON.parse(raw) as Session;
            if (s.accessToken && s.refreshToken) return s;
            get().removeItem(KEY);   // an older format: treat as signed out
        } catch { /* storage blocked or damaged: treat as signed out */ }
    }
    return null;
}

function isRemembered(): boolean {
    try { return localStorage.getItem(KEY) !== null; } catch { return false; }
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

// ---------------- helpers ----------------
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

/** FastAPI sends `detail` as a string (HTTPException) or a list (422 validation errors). */
function errorMessage(j: any, fallback: string): string {
    const d = j?.detail;
    if (typeof d === 'string') return d;
    if (Array.isArray(d) && d.length) {
        return d
            .map((e) => {
                const field = Array.isArray(e?.loc) ? String(e.loc[e.loc.length - 1]) : '';
                return field && field !== 'body' ? `${field}: ${e?.msg}` : String(e?.msg ?? 'Invalid value');
            })
            .join('; ');
    }
    return fallback;
}

function toUser(j: any): AuthUser {
    return { id: j.id ?? null, name: j.name, email: j.email ?? null, role: j.role };
}

/** Build a session from an AuthOut answer (register, login, change-password). */
function toSession(j: any): Session {
    if (!j?.access_token || !j?.refresh_token || !j?.user) {
        throw new Error('Invalid response from server.');
    }
    return {
        accessToken: j.access_token,
        refreshToken: j.refresh_token,
        expiresAt: Date.now() + Number(j.expires_in) * 1000,
        user: toUser(j.user),
    };
}

const JSON_HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };
const OFFLINE = 'Cannot connect to the server. Please try again.';
const EXPIRED = 'Your session has expired. Please sign in again.';

// ---------------- hook ----------------
export function useAuth() {
    const [session, setSession] = useState<Session | null>(read);
    const [checking, setChecking] = useState(() => read() !== null);
    // Kept so App and Settings keep compiling. The new API has no API keys, so this stays null.
    const [newKey, setNewKey] = useState<string | null>(null);

    // Always the latest session, for callbacks that must not use a stale value.
    const sessionRef = useRef<Session | null>(session);
    // One refresh at a time. Rotation treats a reused refresh token as theft and
    // revokes the whole session, so two parallel refreshes would sign the user out.
    const refreshRef = useRef<Promise<Session | null> | null>(null);

    const apply = useCallback((next: Session | null, remember?: boolean) => {
        const keep = remember ?? isRemembered();
        sessionRef.current = next;
        setSession(next);
        write(next, keep);
    }, []);

    /** Forget the session on this device only (no server call). */
    const clearLocal = useCallback(() => {
        apply(null);
        setNewKey(null);
    }, [apply]);

    const clearNewKey = useCallback(() => setNewKey(null), []);

    /** Exchange the refresh token for a new pair. Resolves null when the server rejects it. */
    const refresh = useCallback((): Promise<Session | null> => {
        if (refreshRef.current) return refreshRef.current;

        const run = async (): Promise<Session | null> => {
            // Another tab may have rotated the token already: prefer what is stored.
            const stored = read();
            const mine = sessionRef.current;
            const current = stored && mine && stored.user.id === mine.user.id ? stored : mine;
            if (!current) return null;

            let r: Response;
            try {
                r = await fetch(`${API}/api/auth/refresh`, {
                    method: 'POST',
                    headers: JSON_HEADERS,
                    body: JSON.stringify({ refresh_token: current.refreshToken }),
                });
            } catch {
                throw new Error(OFFLINE);
            }

            if (r.status === 401) { clearLocal(); return null; }
            const j = await readJson(r);
            if (!r.ok) throw new Error(errorMessage(j, `Session refresh failed (HTTP ${r.status}).`));

            const next: Session = {
                accessToken: j.access_token,
                refreshToken: j.refresh_token,
                expiresAt: Date.now() + Number(j.expires_in) * 1000,
                user: current.user,   // the refresh answer has no user
            };
            apply(next);
            return next;
        };

        const p: Promise<Session | null> = run().finally(() => { refreshRef.current = null; });
        refreshRef.current = p;
        return p;
    }, [apply, clearLocal]);

    /**
     * fetch() for protected routes: adds the Bearer token, refreshes it when it is about
     * to expire, and retries once after a 401. `path` starts with "/", e.g. "/api/users/me".
     */
    const authFetch = useCallback(async (path: string, init: RequestInit = {}): Promise<Response> => {
        let s = sessionRef.current;
        if (!s) throw new Error('You are signed out.');
        if (s.expiresAt - Date.now() < SKEW) {
            s = await refresh();
            if (!s) throw new Error(EXPIRED);
        }

        const send = async (token: string) => {
            const headers = new Headers(init.headers);
            headers.set('Authorization', `Bearer ${token}`);
            if (!headers.has('Accept')) headers.set('Accept', 'application/json');
            try {
                return await fetch(`${API}${path}`, { ...init, headers });
            } catch {
                throw new Error(OFFLINE);
            }
        };

        let r = await send(s.accessToken);
        if (r.status === 401) {
            // Someone else may have refreshed while this request was in flight.
            const latest = sessionRef.current;
            const next = latest && latest.accessToken !== s.accessToken ? latest : await refresh();
            if (!next) throw new Error(EXPIRED);
            r = await send(next.accessToken);
        }
        return r;
    }, [refresh]);

    /** authFetch + JSON + readable errors. Resolves with the parsed body (undefined for 204). */
    const api = useCallback(async (path: string, init: RequestInit = {}): Promise<any> => {
        const r = await authFetch(path, init);
        if (r.status === 204) return undefined;
        const j = await readJson(r);
        if (!r.ok) throw new Error(errorMessage(j, `Request failed (HTTP ${r.status}).`));
        return j;
    }, [authFetch]);

    // ---------------- sign in / up / out ----------------
    const login = useCallback(async (email: string, password: string, remember: boolean) => {
        let r: Response;
        try {
            r = await fetch(`${API}/api/auth/login`, {
                method: 'POST',
                headers: JSON_HEADERS,
                body: JSON.stringify({ email: email.trim(), password }),
            });
        } catch {
            throw new Error(OFFLINE);
        }
        const j = await readJson(r);
        if (!r.ok) throw new Error(errorMessage(j, `Login failed (HTTP ${r.status}).`));
        apply(toSession(j), remember);
    }, [apply]);

    /** Create an account and sign in. Resolves like before so Register.tsx needs no change. */
    const register = useCallback(async (data: {
        name: string;
        email: string;
        password: string;
    }): Promise<{ apiKey: string | null; finish: () => void }> => {
        let r: Response;
        try {
            r = await fetch(`${API}/api/auth/register`, {
                method: 'POST',
                headers: JSON_HEADERS,
                body: JSON.stringify({
                    name: data.name.trim(),
                    email: data.email.trim(),
                    password: data.password,
                }),
            });
        } catch {
            throw new Error(OFFLINE);
        }
        const j = await readJson(r);
        if (!r.ok) throw new Error(errorMessage(j, `Registration failed (HTTP ${r.status}).`));

        apply(toSession(j), false);
        setNewKey(null);
        // There is no API key to show, so Register calls finish() straight away.
        return { apiKey: null, finish: () => {} };
    }, [apply]);

    /** Sign out here: revoke this session's refresh tokens on the server, then forget it. */
    const logout = useCallback(() => {
        const s = sessionRef.current;
        if (s) {
            fetch(`${API}/api/auth/logout`, {
                method: 'POST',
                headers: JSON_HEADERS,
                body: JSON.stringify({ refresh_token: s.refreshToken }),
            }).catch(() => { /* offline: the token still expires on its own */ });
        }
        clearLocal();
    }, [clearLocal]);

    /** Sign out on every device. */
    const logoutAll = useCallback(async () => {
        await api('/api/auth/logout-all', { method: 'POST' });
        clearLocal();
    }, [api, clearLocal]);

    // ---------------- account ----------------
    const updateProfile = useCallback(async (name: string) => {
        const j = await api('/api/users/me', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: name.trim() }),
        });
        const s = sessionRef.current;
        if (s) apply({ ...s, user: toUser(j) });
    }, [api, apply]);

    /** Changes the password. Other devices are signed out and this one gets a fresh session. */
    const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
        const j = await api('/api/users/me/change-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
        });
        apply(toSession(j));
    }, [api, apply]);

    /** The new backend has no API keys. Kept so Settings.tsx still compiles. */
    const createKey = useCallback(async (): Promise<string> => {
        throw new Error('API keys are not available with this server.');
    }, []);

    // ---------------- lifecycle ----------------
    // A saved session may be stale (user disabled, server secret changed): ask the server once.
    useEffect(() => {
        if (!sessionRef.current) { setChecking(false); return; }
        let live = true;
        authFetch('/api/users/me')
            .then(async (r) => {
                if (!live) return;
                if (r.status === 401 || r.status === 403) { clearLocal(); return; }   // expired or disabled
                if (r.ok) {
                    const j = await readJson(r);
                    const s = sessionRef.current;
                    if (s) apply({ ...s, user: toUser(j) });
                }
            })
            .catch(() => { /* server unreachable: keep the session, the next request will tell */ })
            .finally(() => { if (live) setChecking(false); });
        return () => { live = false; };
    }, [authFetch, apply, clearLocal]);

    // Refresh shortly before the access token expires, so the user is never signed out mid-use.
    useEffect(() => {
        if (!session) return;
        const wait = Math.min(session.expiresAt - Date.now() - SKEW, 2 ** 31 - 1);
        const t = setTimeout(() => { refresh().catch(() => { /* the next request retries */ }); }, Math.max(0, wait));
        return () => clearTimeout(t);
    }, [session, refresh]);

    return {
        user: session?.user ?? null,
        token: session?.accessToken ?? null,   // prefer authFetch/api: this one can be about to expire
        checking,
        login,
        register,
        logout,
        logoutAll,
        authFetch,
        api,
        updateProfile,
        changePassword,
        newKey,
        clearNewKey,
        createKey,
    };
}