import {
    useCallback,
    useEffect,
    useRef,
    useState,
    useSyncExternalStore,
} from 'react';

import type { Endpoint, OcrResponse } from '../types';

// ============================================================
// COPY HOOK
// ============================================================

export function useCopy() {
    const [copied, setCopied] = useState<string | null>(null);
    const timer = useRef<number | undefined>(undefined);

    const copy = useCallback(async (text: string, id: string) => {
        try {
            await navigator.clipboard.writeText(text);

            setCopied(id);

            window.clearTimeout(timer.current);

            timer.current = window.setTimeout(() => {
                setCopied(null);
            }, 1500);
        } catch {
            setCopied(null);
        }
    }, []);

    useEffect(() => {
        return () => window.clearTimeout(timer.current);
    }, []);

    return { copied, copy };
}

// ============================================================
// THEME CONFIGURATION
// ============================================================

export const STYLES = [
    { id: 'console', label: 'Console', sw: ['#f5f5f9', '#ffffff', '#4f46e5'] },
    { id: 'editorial', label: 'Editorial', sw: ['#f6f1e9', '#fffdf8', '#c2410c'] },
    { id: 'neon', label: 'Neon night', sw: ['#07070d', '#0f0f1a', '#22d3ee'] },
    { id: 'pastel', label: 'Pastel', sw: ['#fdf2f8', '#ffffff', '#db2777'] },
    { id: 'ocean', label: 'Ocean', sw: ['#eef6fb', '#ffffff', '#0369a1'] },
    { id: 'forest', label: 'Forest', sw: ['#f1f5ee', '#fcfdfa', '#2f7d4f'] },
    { id: 'dusk', label: 'Dusk', sw: ['#14101f', '#1c1730', '#a78bfa'] },
    { id: 'mono', label: 'Mono', sw: ['#fafafa', '#ffffff', '#111111'] },
    { id: 'midnight', label: 'Midnight', sw: ['#0d1117', '#161b22', '#58a6ff'] },
] as const;

export type StyleId = (typeof STYLES)[number]['id'];

const STYLE_KEY = 'ocr_style';
const DEFAULT_STYLE: StyleId = 'ocean';

const isStyle = (value: unknown): value is StyleId =>
    STYLES.some((item) => item.id === value);

// ============================================================
// THEME STORE
// ============================================================

function loadStyle(): StyleId {
    if (typeof window === 'undefined') return DEFAULT_STYLE;

    try {
        const value = localStorage.getItem(STYLE_KEY);
        return isStyle(value) ? value : DEFAULT_STYLE;
    } catch {
        return DEFAULT_STYLE;
    }
}

let currentStyle: StyleId = loadStyle();

const listeners = new Set<() => void>();

function getStyleSnapshot(): StyleId {
    return currentStyle;
}

function subscribeStyle(listener: () => void): () => void {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

function applyStyle(style: StyleId): void {
    if (!isStyle(style) || currentStyle === style) return;

    currentStyle = style;

    if (typeof document !== 'undefined') {
        document.documentElement.dataset.style = style;
    }

    try {
        localStorage.setItem(STYLE_KEY, style);
    } catch {
        // Ignore unavailable storage.
    }

    listeners.forEach((listener) => listener());
}

// Apply saved theme before the first React render.
if (typeof document !== 'undefined') {
    document.documentElement.dataset.style = currentStyle;
}

// Synchronize changes from other browser tabs.
if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
        if (event.key !== STYLE_KEY) return;

        const newStyle = isStyle(event.newValue)
            ? event.newValue
            : DEFAULT_STYLE;

        if (currentStyle === newStyle) return;

        currentStyle = newStyle;
        document.documentElement.dataset.style = newStyle;

        listeners.forEach((listener) => listener());
    });
}

// ============================================================
// USE STYLE HOOK
// ============================================================

export function useStyle(): [StyleId, (style: StyleId) => void] {
    const style = useSyncExternalStore(
        subscribeStyle,
        getStyleSnapshot,
        () => DEFAULT_STYLE,
    );

    const setStyle = useCallback((newStyle: StyleId) => {
        applyStyle(newStyle);
    }, []);

    return [style, setStyle];
}

// ============================================================
// LOGO THEME
// ============================================================

export interface LogoTheme {
    logo: string;
    glow: string;
    ping: string;
    title: string;
}

export const LOGO_THEMES: Record<StyleId, LogoTheme> = {
    console: {
        logo: 'from-indigo-600 via-blue-600 to-violet-600',
        glow: 'shadow-indigo-500/30',
        ping: 'bg-indigo-400/20',
        title: 'from-indigo-600 via-blue-500 to-violet-500',
    },
    editorial: {
        logo: 'from-amber-500 via-orange-600 to-rose-600',
        glow: 'shadow-orange-500/30',
        ping: 'bg-orange-400/20',
        title: 'from-amber-600 via-orange-500 to-rose-500',
    },
    neon: {
        logo: 'from-blue-600 via-indigo-600 to-purple-600',
        glow: 'shadow-blue-500/30',
        ping: 'bg-cyan-400/20',
        title: 'from-blue-500 via-purple-500 to-cyan-400',
    },
    pastel: {
        logo: 'from-pink-400 via-fuchsia-500 to-purple-400',
        glow: 'shadow-pink-500/30',
        ping: 'bg-pink-300/20',
        title: 'from-pink-500 via-fuchsia-500 to-purple-500',
    },
    ocean: {
        logo: 'from-sky-500 via-blue-600 to-cyan-500',
        glow: 'shadow-sky-500/30',
        ping: 'bg-cyan-300/20',
        title: 'from-sky-600 via-blue-500 to-cyan-500',
    },
    forest: {
        logo: 'from-green-600 via-emerald-500 to-teal-500',
        glow: 'shadow-green-500/30',
        ping: 'bg-emerald-300/20',
        title: 'from-green-700 via-emerald-500 to-teal-500',
    },
    dusk: {
        logo: 'from-violet-600 via-purple-600 to-fuchsia-500',
        glow: 'shadow-violet-500/30',
        ping: 'bg-violet-300/20',
        title: 'from-violet-400 via-purple-400 to-fuchsia-400',
    },
    mono: {
        logo: 'from-zinc-700 via-neutral-800 to-black',
        glow: 'shadow-black/20',
        ping: 'bg-white/20',
        title: 'from-zinc-900 via-neutral-700 to-black',
    },
    midnight: {
        logo: 'from-blue-600 via-indigo-600 to-slate-700',
        glow: 'shadow-blue-500/30',
        ping: 'bg-blue-300/20',
        title: 'from-blue-500 via-indigo-400 to-sky-400',
    },
};

export function getLogoTheme(style: StyleId): LogoTheme {
    return LOGO_THEMES[style] ?? LOGO_THEMES.ocean;
}

// ============================================================
// OCR RESPONSE HELPERS
// ============================================================

export function extraFields(data: OcrResponse): [string, string][] {
    return Object.entries(data)
        .filter(([key, value]) => key !== 'lines' && value != null && value !== '')
        .map(([key, value]) => [
            key,
            typeof value === 'string' ? value : JSON.stringify(value),
        ]);
}

// ============================================================
// CURL SAMPLE
// ============================================================

export function curlSample(ep: Endpoint): string {
    return `curl -X POST "${location.origin}${ep.path}" \\
  -H "X-API-Key: YOUR_TOKEN" \\
  -F "image=@photo.jpg"`;
}
