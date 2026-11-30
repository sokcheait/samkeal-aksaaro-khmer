import { useCallback, useEffect, useRef, useState } from 'react';
import type { Endpoint, OcrResponse } from '../types';

export function useCopy() {
    const [copied, setCopied] = useState<string | null>(null);
    const timer = useRef<number | undefined>(undefined);
    const copy = useCallback(async (text: string, id: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(id);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCopied(null), 1500);
        } catch {
            setCopied(null);
        }
    }, []);
    return { copied, copy };
}
export const STYLES = [
    { id: 'console',   label: 'Console',    sw: ['#f5f5f9', '#ffffff', '#4f46e5'] },
    { id: 'editorial', label: 'Editorial',  sw: ['#f6f1e9', '#fffdf8', '#c2410c'] },
    { id: 'neon',      label: 'Neon night', sw: ['#07070d', '#0f0f1a', '#22d3ee'] },
    { id: 'pastel',    label: 'Pastel',     sw: ['#fdf2f8', '#ffffff', '#db2777'] },
    { id: 'ocean',     label: 'Ocean',      sw: ['#eef6fb', '#ffffff', '#0369a1'] },
    { id: 'forest',    label: 'Forest',     sw: ['#f1f5ee', '#fcfdfa', '#2f7d4f'] },
    { id: 'dusk',      label: 'Dusk',       sw: ['#14101f', '#1c1730', '#a78bfa'] },
    { id: 'mono',      label: 'Mono',       sw: ['#fafafa', '#ffffff', '#111111'] },
    { id: 'midnight',  label: 'Midnight',   sw: ['#0d1117', '#161b22', '#58a6ff'] },
] as const;
export type StyleId = (typeof STYLES)[number]['id'];

const STYLE_KEY = 'ocr_style';
const DEFAULT_STYLE: StyleId = 'ocean'; // used on the first visit and when the saved value is not valid
const isStyle = (v: unknown): v is StyleId => STYLES.some((s) => s.id === v);

function loadStyle(): StyleId {
    try {
        const v = localStorage.getItem(STYLE_KEY);
        return isStyle(v) ? v : DEFAULT_STYLE;
    } catch {
        return DEFAULT_STYLE; // storage blocked (private mode)
    }
}

// runs once when this file loads, before React renders: no flash of the wrong style
if (typeof document !== 'undefined') document.documentElement.dataset.style = loadStyle();

export function useStyle() {
    const [style, setStyle] = useState<StyleId>(loadStyle);

    // save only when the user picks a style
    const change = useCallback((s: StyleId) => {
        setStyle(s);
        document.documentElement.dataset.style = s;
        try { localStorage.setItem(STYLE_KEY, s); } catch { /* ignore */ }
    }, []);

    // keep other open tabs in sync
    useEffect(() => {
        const onStorage = (e: StorageEvent) => {
        if (e.key !== STYLE_KEY) return;
        const v = loadStyle();
        setStyle(v);
            document.documentElement.dataset.style = v;
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    return [style, change] as const;
}

/** Fields of the response other than `lines` (name, id number, ...), as plain strings. */
export function extraFields(data: OcrResponse): [string, string][] {
    return Object.entries(data)
        .filter(([k, v]) => k !== 'lines' && v != null && v !== '')
        .map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]);
}

export function curlSample(ep: Endpoint): string {
    return `curl -X POST "${location.origin}${ep.path}" \\\n  -H "X-API-Key: YOUR_TOKEN" \\\n  -F "image=@photo.jpg"`;
}