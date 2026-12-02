import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';

// src/components/ui/Toast.tsx
// Small, non-blocking messages. Wrap the app once in <ToastProvider>, then anywhere:
//   const toast = useToast();  toast.success('Saved');  toast.error('Could not save');
// Each toast springs in from the right, pops its icon badge, draws the icon, and slides out when
// it closes. The rounded border itself runs around the toast while it waits (and refills when
// paused). All motion is off for "reduce motion".

type Kind = 'success' | 'error' | 'info';
type Item = { id: number; kind: Kind; message: string };
type ToastApi = {
    success: (message: string) => void;
    error: (message: string) => void;
    info: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const DURATION = 4000; // ms before a toast closes by itself
const EXIT_MS = 200; // slide-out time before the toast is removed
const MAX_VISIBLE = 4;

// keyframes live here so the component works without touching your CSS or Tailwind config
const CSS = `
@keyframes tt-pop { 0% { transform: scale(0) } 60% { transform: scale(1.2) } 100% { transform: scale(1) } }
@keyframes tt-draw { from { stroke-dashoffset: 1 } to { stroke-dashoffset: 0 } }
@keyframes tt-shake { 0%,100% { transform: translateX(0) } 20% { transform: translateX(-4px) } 40% { transform: translateX(4px) } 60% { transform: translateX(-3px) } 80% { transform: translateX(2px) } }
.tt-badge { animation: tt-pop .4s cubic-bezier(.34,1.56,.64,1) .12s both }
.tt-badge-error { animation: tt-pop .4s cubic-bezier(.34,1.56,.64,1) .12s both, tt-shake .45s ease-in-out .55s }
.tt-draw path { stroke-dasharray: 1; stroke-dashoffset: 1; animation: tt-draw .35s ease-out .3s forwards }
@media (prefers-reduced-motion: reduce) {
  .tt-badge, .tt-badge-error { animation: none }
  .tt-draw path { animation: none; stroke-dashoffset: 0 }
}`;

const BADGE: Record<Kind, string> = {
    success: 'bg-accent-soft text-accent',
    error: 'border border-bad text-bad',
    info: 'border border-line text-muted',
};
// colour of the running border (the SVG stroke uses currentColor)
const RING: Record<Kind, string> = {
    success: 'text-accent',
    error: 'text-bad',
    info: 'text-muted',
};

const RADIUS = 28; // keep in sync with rounded-[28px] below

function Icon({ kind }: { kind: Kind }) {
    const common = {
        viewBox: '0 0 24 24',
        className: 'tt-draw h-4 w-4',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2.5,
        strokeLinecap: 'round' as const,
        strokeLinejoin: 'round' as const,
        'aria-hidden': true,
    };
    if (kind === 'success')
        return (
            <svg {...common}>
                <path pathLength={1} d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
        );
    if (kind === 'error')
        return (
            <svg {...common}>
                <path pathLength={1} d="M7 7l10 10M17 7 7 17" />
            </svg>
        );
    return (
        <svg {...common}>
            <path pathLength={1} d="M12 11v6M12 7.5v.01" />
        </svg>
    );
}

function ToastItem({ item, onClose }: { item: Item; onClose: (id: number) => void }) {
    const [shown, setShown] = useState(false);
    const [paused, setPaused] = useState(false);
    const [leaving, setLeaving] = useState(false);

    // slide in on the next frame
    useEffect(() => {
        const raf = requestAnimationFrame(() => setShown(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    // slide out, then remove
    const dismiss = useCallback(() => {
        setLeaving(true);
        window.setTimeout(() => onClose(item.id), EXIT_MS);
    }, [item.id, onClose]);

    // close after DURATION; hovering or focusing the toast pauses (and restarts) the timer
    useEffect(() => {
        if (paused || leaving) return;
        const timer = setTimeout(dismiss, DURATION);
        return () => clearTimeout(timer);
    }, [paused, leaving, dismiss]);

    const visible = shown && !leaving;
    const running = visible && !paused;

    return (
        <div
            role={item.kind === 'error' ? 'alert' : 'status'}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            className={`pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-[28px] border border-line bg-panel py-3.5 pl-3.5 pr-4 text-sm shadow-xl transition motion-reduce:transition-none ${
                visible
                    ? 'translate-x-0 scale-100 opacity-100 duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]'
                    : 'translate-x-10 scale-95 opacity-0 duration-200 ease-in'
            }`}
        >
            <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${BADGE[item.kind]} ${
                    item.kind === 'error' ? 'tt-badge-error' : 'tt-badge'
                }`}
            >
                <Icon kind={item.kind} />
            </span>
            <p className="min-w-0 flex-1 break-words font-medium leading-snug">{item.message}</p>
            <button
                type="button"
                onClick={dismiss}
                aria-label="Dismiss"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-lg leading-none text-muted transition-colors hover:bg-page hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
                ×
            </button>

            {/* running border: drains clockwise over DURATION, refills while paused */}
            <svg aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full motion-reduce:hidden ${RING[item.kind]}`}>
                <rect
                    x="1.5"
                    y="1.5"
                    rx={RADIUS - 1.5}
                    ry={RADIUS - 1.5}
                    pathLength={1}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeDasharray="1"
                    style={{
                        width: 'calc(100% - 3px)',
                        height: 'calc(100% - 3px)',
                        strokeDashoffset: running ? 1 : 0,
                        transitionProperty: 'stroke-dashoffset',
                        transitionTimingFunction: 'linear',
                        transitionDuration: running ? `${DURATION}ms` : '150ms',
                    }}
                />
            </svg>
        </div>
    );
}

export function ToastProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<Item[]>([]);
    const nextId = useRef(0);

    const close = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), []);

    const push = useCallback((kind: Kind, message: string) => {
        const id = ++nextId.current;
        setItems((list) => [...list.slice(-(MAX_VISIBLE - 1)), { id, kind, message }]);
    }, []);

    const api = useMemo<ToastApi>(
        () => ({
            success: (m) => push('success', m),
            error: (m) => push('error', m),
            info: (m) => push('info', m),
        }),
        [push],
    );

    return (
        <ToastContext.Provider value={api}>
            {children}
            <style>{CSS}</style>
            <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center p-4 sm:items-end sm:p-6">
                <div className="flex w-full max-w-sm flex-col gap-3">
                    {items.map((t) => (
                        <ToastItem key={t.id} item={t} onClose={close} />
                    ))}
                </div>
            </div>
        </ToastContext.Provider>
    );
}

export function useToast(): ToastApi {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
    return ctx;
}