import { useT, type Key } from '../../hooks/i18n';
import { useCopy } from '../../hooks/util';

// Empty = same origin (Vite proxy in dev, vercel.json in prod). Only used to show the curl example.
const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/+$/, '');
const API_SHOWN = API_BASE || window.location.origin;

const CURL = `curl -X POST ${API_SHOWN}/api/id-card-ocr \\
    -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \\
    -F "image=@id-card.jpg"`;

const STEPS: Key[] = ['home.s1', 'home.s2', 'home.s3'];

const STEP_ICONS = [
    // 1: create account
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM19 8v6M22 11h-6',
    // 2: get token
    'M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8Zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4',
    // 3: send the image
    'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
];

const ICON_COPY = 'M9 9h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2ZM5 15H4a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1';
const ICON_CHECK = 'M20 6 9 17l-5-5';
const ICON_ARROW = 'M9 6l6 6-6 6';

function Icon({ d, className = 'size-5', sw = 1.8 }: { d: string; className?: string; sw?: number }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={sw}
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={d} />
        </svg>
    );
}

// colors one curl token (this is a dark terminal, so the colors are fixed)
function tokenClass(tok: string): string {
    if (tok === 'curl') return 'font-semibold text-emerald-400';
    if (/^-[A-Za-z]$/.test(tok)) return 'text-amber-300';
    if (tok.startsWith('"')) return 'text-sky-300';
    if (/^https?:\/\//.test(tok)) return 'text-violet-300';
    if (tok === '\\') return 'text-slate-500';
    return 'text-slate-200';
}

function CurlCode({ code }: { code: string }) {
    return (
        <>
            {code.split('\n').map((line, li) => (
                <div key={li} className="flex">
                    <span aria-hidden="true" className="w-6 shrink-0 select-none text-slate-600">
                        {li === 0 ? '$' : ''}
                    </span>
                    <span className="whitespace-pre">
                        {(line.match(/"[^"]*"|\s+|\S+/g) ?? []).map((tok, i) => (
                            <span key={i} className={tokenClass(tok)}>{tok}</span>
                        ))}
                    </span>
                </div>
            ))}
        </>
    );
}

export default function QuickStart() {
    const t = useT();
    const { copied, copy } = useCopy();
    const isCopied = copied === 'curl';

    return (
        <section id="start" className="scroll-mt-16 pb-16">
            <div className="mb-8">
                <h2 className="font-head text-2xl font-bold sm:text-3xl">{t('home.start')}</h2>
                <span className="mt-3 block h-1 w-16 rounded-full bg-accent" />
            </div>

            <ol className="grid gap-8 sm:grid-cols-3">
                {STEPS.map((s, i) => (
                    <li
                        key={s}
                        className="group relative overflow-hidden rounded-2xl border border-line bg-panel p-6 shadow-sm transition duration-300 hover:-translate-y-1.5 hover:border-accent/50 hover:shadow-xl hover:shadow-accent/10"
                    >
                        {/* top accent line */}
                        <span aria-hidden="true"
                              className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-accent transition-transform duration-500 group-hover:scale-x-100" />
                        {/* big faint number */}
                        <span aria-hidden="true"
                              className="pointer-events-none absolute -right-1 -top-3 font-head text-7xl font-bold text-accent/10 transition-colors duration-300 group-hover:text-accent/20">
                            {i + 1}
                        </span>

                        <div className="relative grid size-12 place-items-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20 transition duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-accent group-hover:text-white">
                            <Icon d={STEP_ICONS[i]} className="size-6" />
                        </div>

                        <span className="relative mt-5 block text-xs font-semibold uppercase tracking-wider text-accent">
                            {t('home.step')} {i + 1}
                        </span>
                        <p className="relative mt-1.5 leading-7">{t(s)}</p>

                        {/* arrow to the next step (desktop only) */}
                        {i < STEPS.length - 1 && (
                            <span aria-hidden="true"
                                  className="absolute -right-7 top-1/2 z-10 hidden size-6 -translate-y-1/2 place-items-center rounded-full border border-line bg-panel text-accent sm:grid">
                                <Icon d={ICON_ARROW} className="size-3.5" sw={2.4} />
                            </span>
                        )}
                    </li>
                ))}
            </ol>

            {/* terminal */}
            <div className="relative mt-10">
                <div aria-hidden="true" className="absolute -inset-3 -z-10 rounded-[1.75rem] bg-accent/10 blur-2xl" />

                <div className="overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-950 shadow-2xl shadow-accent/10">
                    <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-2.5">
                        <div className="flex items-center gap-4">
                            <div className="flex gap-1.5" aria-hidden="true">
                                <span className="size-3 rounded-full bg-red-400/80" />
                                <span className="size-3 rounded-full bg-amber-300/80" />
                                <span className="size-3 rounded-full bg-emerald-400/80" />
                            </div>
                            <span className="text-sm text-slate-400">{t('home.curl')}</span>
                        </div>

                        <button
                            type="button"
                            onClick={() => copy(CURL, 'curl')}
                            aria-live="polite"
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                                isCopied
                                    ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
                                    : 'border-white/15 text-slate-300 hover:border-accent hover:bg-accent/10 hover:text-white'}`}
                        >
                            <Icon d={isCopied ? ICON_CHECK : ICON_COPY} className="size-3.5" sw={2.2} />
                            {isCopied ? t('home.copied') : t('home.copy')}
                        </button>
                    </div>

                    <pre className="overflow-x-auto p-5 font-code text-sm leading-7">
                        <CurlCode code={CURL} />
                    </pre>
                </div>
            </div>
        </section>
    );
}