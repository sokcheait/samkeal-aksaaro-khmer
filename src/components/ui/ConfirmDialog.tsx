import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from 'react';

// src/components/ui/ConfirmDialog.tsx
// A confirmation dialog with no extra package. It uses the browser's native <dialog>,
// so focus is trapped inside it and Esc closes it. Wrap the app once in <ConfirmProvider>, then:
//   const askConfirm = useConfirm();
//   if (await askConfirm({ title: 'Delete?', text: '...', danger: true })) { ... }
// Motion: the backdrop fades, the card springs in, the icon pops (a warning icon also wobbles and
// sends out one pulse ring), then the text and buttons rise in one after another. All of it is
// switched off for "reduce motion".

type ConfirmOptions = {
    title: string;
    text?: string;
    confirmText?: string;
    cancelText?: string;
    /** Red confirm button, warning icon, and the Cancel button focused first. */
    danger?: boolean;
};

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

const CLOSE_MS = 180; // fade-out time before the dialog is really closed

// keyframes live here so the component works without touching your CSS or Tailwind config
const CSS = `
@keyframes cf-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes cf-pop { 0% { transform: scale(0) rotate(-12deg) } 60% { transform: scale(1.15) rotate(4deg) } 100% { transform: scale(1) rotate(0) } }
@keyframes cf-wobble { 0%,100% { transform: rotate(0) } 20% { transform: rotate(-10deg) } 40% { transform: rotate(8deg) } 60% { transform: rotate(-5deg) } 80% { transform: rotate(3deg) } }
@keyframes cf-ring { from { box-shadow: 0 0 0 0 currentColor } to { box-shadow: 0 0 0 16px transparent } }
@keyframes cf-rise { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
.cf-dialog::backdrop { animation: cf-fade .2s ease-out; transition: opacity .18s }
.cf-dialog[data-open="false"]::backdrop { opacity: 0 }
.cf-icon { animation: cf-pop .5s cubic-bezier(.34,1.56,.64,1) .1s both }
.cf-icon-danger { animation: cf-pop .5s cubic-bezier(.34,1.56,.64,1) .1s both, cf-wobble .5s ease-in-out .65s, cf-ring .9s ease-out .6s }
.cf-rise-1 { animation: cf-rise .35s ease-out .2s both }
.cf-rise-2 { animation: cf-rise .35s ease-out .28s both }
.cf-rise-3 { animation: cf-rise .35s ease-out .36s both }
@media (prefers-reduced-motion: reduce) {
  .cf-dialog::backdrop, .cf-icon, .cf-icon-danger, .cf-rise-1, .cf-rise-2, .cf-rise-3 { animation: none }
}`;

const button =
    'inline-flex h-10 items-center justify-center rounded-xl px-5 text-sm font-semibold transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none';

export function ConfirmProvider({ children }: { children: ReactNode }) {
    const [opts, setOpts] = useState<ConfirmOptions | null>(null);
    const [shown, setShown] = useState(false);
    const dialogRef = useRef<HTMLDialogElement>(null);
    const confirmRef = useRef<HTMLButtonElement>(null);
    const cancelRef = useRef<HTMLButtonElement>(null);
    const resolver = useRef<((value: boolean) => void) | null>(null);
    const closeTimer = useRef(0);

    useEffect(() => () => window.clearTimeout(closeTimer.current), []);

    const askConfirm = useCallback<ConfirmFn>((options) => {
        return new Promise<boolean>((resolve) => {
            window.clearTimeout(closeTimer.current); // a new question while the old one fades out
            resolver.current?.(false); // a dialog that is still open counts as cancelled
            resolver.current = resolve;
            setOpts(options);
        });
    }, []);

    const finish = useCallback((value: boolean) => {
        resolver.current?.(value);
        resolver.current = null;
        setShown(false); // fade out first, then really close
        window.clearTimeout(closeTimer.current);
        closeTimer.current = window.setTimeout(() => {
            dialogRef.current?.close();
            setOpts(null);
        }, CLOSE_MS);
    }, []);

    // open the dialog when a question arrives, pop it in, then move focus to the safe button
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!opts || !dialog) return;
        if (!dialog.open) dialog.showModal();
        const raf = requestAnimationFrame(() => setShown(true));
        (opts.danger ? cancelRef : confirmRef).current?.focus();
        return () => cancelAnimationFrame(raf);
    }, [opts]);

    const danger = !!opts?.danger;

    return (
        <ConfirmContext.Provider value={askConfirm}>
            {children}
            <style>{CSS}</style>
            <dialog
                ref={dialogRef}
                data-open={shown}
                aria-labelledby="confirm-title"
                aria-describedby="confirm-text"
                onCancel={(e) => {
                    e.preventDefault(); // Esc: answer "no" through finish()
                    finish(false);
                }}
                onClick={(e) => {
                    if (e.target === e.currentTarget) finish(false); // click on the backdrop
                }}
                className={`cf-dialog m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-3xl border border-line bg-panel p-0 text-inherit shadow-2xl transition backdrop:bg-black/50 backdrop:backdrop-blur-sm motion-reduce:transition-none ${
                    shown
                        ? 'scale-100 opacity-100 duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]'
                        : 'scale-95 opacity-0 duration-200 ease-in'
                }`}
            >
                {opts && (
                    <>
                        <div className="flex flex-col items-center gap-4 p-6 text-center sm:p-7">
                            <span
                                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
                                    danger ? 'cf-icon-danger border-2 border-bad text-bad' : 'cf-icon bg-accent-soft text-accent'
                                }`}
                                aria-hidden="true"
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    className="h-6 w-6"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    {danger ? (
                                        <>
                                            <path d="M12 8v5M12 16.5v.01" />
                                            <path d="M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
                                        </>
                                    ) : (
                                        <>
                                            <circle cx="12" cy="12" r="9" />
                                            <path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8M12 16.8v.01" />
                                        </>
                                    )}
                                </svg>
                            </span>
                            <div className="min-w-0 pt-0.5">
                                <h2 id="confirm-title" className="cf-rise-1 font-head text-xl font-bold tracking-tight">
                                    {opts.title}
                                </h2>
                                {opts.text && (
                                    <p id="confirm-text" className="cf-rise-2 mt-2 text-sm leading-relaxed text-muted">
                                        {opts.text}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="cf-rise-3 flex flex-col-reverse gap-2 border-t border-line bg-page px-6 py-4 sm:flex-row sm:justify-center sm:px-7">
                            <button
                                ref={cancelRef}
                                type="button"
                                onClick={() => finish(false)}
                                className={`${button} border border-line bg-panel hover:border-accent hover:text-accent focus-visible:outline-accent`}
                            >
                                {opts.cancelText ?? 'Cancel'}
                            </button>
                            <button
                                ref={confirmRef}
                                type="button"
                                onClick={() => finish(true)}
                                className={`${button} text-white shadow-sm hover:brightness-110 ${
                                    danger ? 'bg-bad focus-visible:outline-bad' : 'bg-accent focus-visible:outline-accent'
                                }`}
                            >
                                {opts.confirmText ?? 'Confirm'}
                            </button>
                        </div>
                    </>
                )}
            </dialog>
        </ConfirmContext.Provider>
    );
}

export function useConfirm(): ConfirmFn {
    const ctx = useContext(ConfirmContext);
    if (!ctx) throw new Error('useConfirm must be used inside <ConfirmProvider>');
    return ctx;
}