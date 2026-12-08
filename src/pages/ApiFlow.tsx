import { useEffect, useState } from 'react';
import { ENDPOINTS } from '../endpoints';
import { useT } from '../hooks/i18n';

const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/+$/, '');
const STEP_MS = 1400;     // speed of the animation
const HEALTH_MS = 10000;  // how often the real API is checked

// Face compare is shown here as one more tab. It is kept in this file, not in ENDPOINTS, because other
// parts of the app build their curl examples from ENDPOINTS with a single "image" file, and face compare takes two.
const FACE_FLOW = {
    id: 'face-compare',
    name: 'Face Compare',
    method: 'POST',
    path: '/api/face-compare',
    steps: ['Upload 2 images', 'Find the faces', 'Compare', 'Match score'],
};
const FLOW = [...ENDPOINTS, FACE_FLOW];

const ICONS = {
    send: 'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z',
    upload: 'M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9M12 20v-8M9 15l3-3 3 3',
    scan: 'M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M7 12h10',
    text: 'M4 6h16M4 12h10M4 18h13',
    data: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3ZM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
    done: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM8 12l3 3 5-6',
    chip: 'M7 7h10v10H7ZM10 10h4v4h-4ZM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3',
};
const MIDDLE = [ICONS.upload, ICONS.scan, ICONS.text, ICONS.data];

// keyframes kept here, so no CSS file changes are needed
const CSS = `
@keyframes flow-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
@keyframes flow-packet-x { from { left: 0; opacity: 0 } 20%,80% { opacity: 1 } to { left: 100%; opacity: 0 } }
@keyframes flow-packet-y { from { top: 0; opacity: 0 } 20%,80% { opacity: 1 } to { top: 100%; opacity: 0 } }
@keyframes flow-draw { from { stroke-dashoffset: 60 } to { stroke-dashoffset: 0 } }
.flow-float { animation: flow-float 2s ease-in-out infinite }
.flow-draw path { stroke-dasharray: 60; animation: flow-draw 1.2s ease-out forwards }
.flow-packet { animation: flow-packet-y 1.4s linear infinite }
@media (min-width: 768px) { .flow-packet { animation-name: flow-packet-x } }
@media (prefers-reduced-motion: reduce) { .flow-float, .flow-draw path, .flow-packet { animation: none } .flow-packet { display: none } }`;

function Icon({ d, className = 'size-7' }: { d: string; className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8}
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={d} />
        </svg>
    );
}

/** Real check of /api/health, repeated while the tab is visible. */
function useHealth() {
    const [health, setHealth] = useState<{ ok: boolean; ms: number } | null>(null);

    useEffect(() => {
        let alive = true;
        const check = async () => {
            if (document.hidden) return;
            const start = performance.now();
            let ok = false;
            try {
                const r = await fetch(`${API_BASE}/api/health`, { cache: 'no-store' });
                ok = r.ok && (r.headers.get('content-type') ?? '').includes('application/json');
            } catch {
                /* offline */
            }
            if (alive) setHealth({ ok, ms: Math.round(performance.now() - start) });
        };
        check();
        const id = window.setInterval(check, HEALTH_MS);
        return () => { alive = false; window.clearInterval(id); };
    }, []);

    return health;
}

export default function ApiFlow() {
    const t = useT();
    const health = useHealth();
    const [endpointIndex, setEndpointIndex] = useState(0);
    const [step, setStep] = useState(0);
    const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const endpoint = FLOW[endpointIndex];
    const steps = ['Request', ...(endpoint.steps ?? []), 'Response'];

    // loops forever: after the last step it starts again
    useEffect(() => {
        if (!playing) return;
        const id = window.setInterval(() => setStep((s) => (s + 1) % steps.length), STEP_MS);
        return () => window.clearInterval(id);
    }, [playing, steps.length]);

    return (
        <section id="flow" className="scroll-mt-16 pb-14">
            <style>{CSS}</style>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <span className="flow-float grid size-11 place-items-center rounded-2xl bg-accent text-white shadow-lg shadow-accent/30">
                        <Icon d={ICONS.chip} className="size-6" />
                    </span>
                    <h2 className="font-head text-2xl font-bold">{t('home.flow.title')}</h2>
                </div>
                <span role="status" className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-xs">
                    <span className={`size-2 rounded-full ${health === null ? 'bg-muted' : health.ok ? 'animate-pulse bg-emerald-500' : 'bg-bad'}`} />
                    <span className="font-code">
                        /api/health {health === null ? '…' : health.ok ? `${health.ms} ms` : 'offline'}
                    </span>
                </span>
            </div>
            <p className="mt-1 text-sm text-muted">{t('home.flow.demo')}</p>

            <div className="mt-5 overflow-hidden rounded-3xl border border-line bg-panel shadow-xl shadow-accent/10">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3">
                    <div className="flex flex-wrap gap-2">
                        {FLOW.map((e, i) => (
                            <button key={e.id} type="button" aria-pressed={i === endpointIndex}
                                    onClick={() => { setEndpointIndex(i); setStep(0); }}
                                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                                        i === endpointIndex ? 'bg-accent text-white' : 'text-muted hover:bg-accent/10 hover:text-accent'}`}>
                                {e.name}
                            </button>
                        ))}
                    </div>
                    <button type="button" onClick={() => setPlaying((p) => !p)}
                            className="rounded-full border border-line px-4 py-1.5 text-xs font-medium hover:border-accent hover:text-accent">
                        {playing ? t('home.flow.pause') : t('home.flow.play')}
                    </button>
                </div>

                <p className="px-5 pt-4 font-code text-sm">
                    <span className="mr-2 rounded-md bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">{endpoint.method}</span>
                    {endpoint.path}
                </p>

                {/* vertical on phones, a horizontal pipeline on wider screens */}
                <ol className="relative flex flex-col p-5 md:flex-row md:py-10">
                    {steps.map((label, i) => {
                        const done = i < step;
                        const current = i === step;
                        const icon = i === 0 ? ICONS.send : i === steps.length - 1 ? ICONS.done : MIDDLE[(i - 1) % MIDDLE.length];
                        return (
                            <li key={`${endpoint.id}-${label}`} aria-current={current ? 'step' : undefined}
                                className="relative flex gap-4 pb-8 last:pb-0 md:flex-1 md:flex-col md:items-center md:gap-3 md:pb-0 md:text-center">
                                {i < steps.length - 1 && (
                                    <span aria-hidden="true"
                                          className="absolute bottom-0 left-7 top-14 w-0.5 -translate-x-1/2 bg-line md:bottom-auto md:left-[calc(50%+2rem)] md:top-7 md:h-0.5 md:w-[calc(100%-4rem)] md:translate-x-0">
                                        <span className={`absolute inset-0 bg-accent transition-opacity duration-700 ${done ? 'opacity-100' : 'opacity-0'}`} />
                                        {current && playing && (
                                            <span className="flow-packet absolute -ml-[3px] -mt-[3px] size-2 rounded-full bg-accent shadow-[0_0_10px_3px] shadow-accent/70" />
                                        )}
                                    </span>
                                )}

                                <span className="relative grid size-14 shrink-0 place-items-center">
                                    {current && playing && (
                                        <>
                                            <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-2xl bg-accent/25" />
                                            <span aria-hidden="true" className="absolute -inset-2 animate-spin rounded-full border-2 border-dashed border-accent/60 [animation-duration:6s]" />
                                        </>
                                    )}
                                    <span className={`relative grid size-14 place-items-center rounded-2xl border transition-all duration-500 ${
                                        current
                                            ? 'scale-110 border-accent bg-accent text-white shadow-lg shadow-accent/40'
                                            : done
                                              ? 'border-accent/40 bg-accent/10 text-accent'
                                              : 'border-line bg-page text-muted'}`}>
                                        <span className={current && playing ? 'flow-draw' : ''}><Icon d={icon} /></span>
                                    </span>
                                    {done && (
                                        <span aria-hidden="true" className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-emerald-500 text-[11px] font-bold text-white">✓</span>
                                    )}
                                </span>

                                <div className="min-w-0 pt-2 md:px-1">
                                    <p className="font-code text-[10px] uppercase tracking-widest text-muted">{String(i + 1).padStart(2, '0')}</p>
                                    <p className={`text-sm font-medium transition-colors ${current ? 'text-accent' : done ? '' : 'text-muted'}`}>{label}</p>
                                </div>
                            </li>
                        );
                    })}
                </ol>

                {/* overall progress */}
                {/* <div aria-hidden="true" className="h-1 bg-page">
                    <div className="h-full bg-accent transition-all duration-700" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
                </div> */}
            </div>
        </section>
    );
}