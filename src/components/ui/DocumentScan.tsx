import { useEffect, useId, useState, type ReactElement } from 'react';

const INTERVAL = 6500; // ms each document stays on screen

/* ---------- shared pieces ---------- */

// photo with a head, shoulders and blinking face landmarks
const LANDMARKS: [number, number][] = [
    [-10, -8], [10, -8], [0, 2], [-8, 12], [8, 12], [0, 18], [-14, -2], [14, -2],
];

function Photo({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
    const s = w / 100;
    const cx = x + w / 2;
    const cy = y + h * 0.36;
    return (
        <>
            <rect x={x} y={y} width={w} height={h} rx={10}
                  className="fill-accent/10 stroke-accent/40" strokeWidth={1.5} />
            <circle cx={cx} cy={cy} r={22 * s} className="stroke-accent" strokeWidth={2} />
            <path
                d={`M${x + 10 * s} ${y + h - 6}c${6 * s} ${-36 * s} ${74 * s} ${-36 * s} ${80 * s} 0`}
                className="stroke-accent" strokeWidth={2} strokeLinecap="round"
            />
            {LANDMARKS.map(([dx, dy], i) => (
                <circle
                    key={i} cx={cx + dx * s} cy={cy + dy * s} r={2.2}
                    style={{ animationDelay: `${i * 0.2}s` }}
                    className="animate-blink fill-accent motion-reduce:animate-none"
                />
            ))}
        </>
    );
}

// a highlighted "extracted field" box
function Hit({ x, y, w, h, d }: { x: number; y: number; w: number; h: number; d: string }) {
    return (
        <rect
            x={x} y={y} width={w} height={h} rx={6}
            style={{ animationDelay: d }}
            strokeWidth={1.5}
            className="animate-field fill-accent/10 stroke-accent opacity-0 motion-reduce:animate-none motion-reduce:opacity-100"
        />
    );
}

const Header = ({ wTitle = 110 }: { wTitle?: number }) => (
    <>
        <rect x="20" y="30" width="440" height="30" className="fill-accent/15" />
        <rect x="44" y="41" width={wTitle} height="8" rx="4" className="fill-accent/70" />
    </>
);

/* ---------- the documents ---------- */

function IdBody() {
    return (
        <>
            <Header />
            <Photo x={44} y={74} w={100} h={124} />
            {[[74, 200], [100, 160], [126, 180], [152, 130], [178, 170]].map(([y, w]) => (
                <rect key={y} x="168" y={y} width={w} height="10" rx="5" className="fill-muted/35" />
            ))}
            {/* chip */}
            <rect x="392" y="74" width="44" height="34" rx="6" className="stroke-accent/60" strokeWidth={1.5} />
            <path d="M392 91h44M414 74v34" className="stroke-accent/40" strokeWidth={1} />
            {/* MRZ */}
            <path d="M44 236h392M44 256h392" className="stroke-muted/50" strokeWidth={6}
                  strokeDasharray="3 5" strokeLinecap="round" />
            <Hit x={162} y={68} w={212} h={22} d="0s" />
            <Hit x={162} y={94} w={172} h={22} d="0.5s" />
            <Hit x={162} y={120} w={192} h={22} d="1s" />
        </>
    );
}

const PASSPORT_ROWS = [
    { y: 72, w: 170 }, { y: 104, w: 130 }, { y: 136, w: 150 }, { y: 168, w: 110 },
];

function PassportBehind() {
    // the cover peeking out behind the page
    return (
        <rect x="34" y="44" width="438" height="258" rx="22"
              className="fill-accent/25 stroke-accent/40" strokeWidth={1.5} />
    );
}

function PassportBody() {
    return (
        <>
            <Header wTitle={90} />
            <rect x="390" y="41" width="46" height="8" rx="4" className="fill-accent/40" />
            {/* globe watermark */}
            <g className="stroke-accent/20" strokeWidth={1.5}>
                <circle cx="380" cy="168" r="48" />
                <ellipse cx="380" cy="168" rx="20" ry="48" />
                <path d="M332 168h96M340 144h80M340 192h80" />
            </g>
            <Photo x={44} y={72} w={104} h={132} />
            {PASSPORT_ROWS.map((r) => (
                <g key={r.y}>
                    <rect x="172" y={r.y} width="46" height="5" rx="2.5" className="fill-muted/30" />
                    <rect x="172" y={r.y + 12} width={r.w} height="10" rx="5" className="fill-muted/45" />
                </g>
            ))}
            <path d="M44 234h392M44 256h392" className="stroke-muted/55" strokeWidth={8}
                  strokeDasharray="3 4" strokeLinecap="round" />
            <Hit x={166} y={66} w={184} h={34} d="0s" />
            <Hit x={166} y={98} w={144} h={34} d="0.5s" />
            <Hit x={166} y={130} w={164} h={34} d="1s" />
            <Hit x={36} y={222} w={408} h={46} d="1.6s" />
        </>
    );
}

function LicenseBody() {
    return (
        <>
            <Header wTitle={130} />
            <Photo x={44} y={74} w={92} h={112} />
            {[{ y: 74, w: 150 }, { y: 106, w: 120 }, { y: 138, w: 140 }].map((r) => (
                <g key={r.y}>
                    <rect x="160" y={r.y} width="40" height="5" rx="2.5" className="fill-muted/30" />
                    <rect x="160" y={r.y + 12} width={r.w} height="10" rx="5" className="fill-muted/45" />
                </g>
            ))}
            {/* vehicle categories */}
            {[0, 1, 2, 3].map((i) => (
                <rect key={i} x={160 + i * 30} y="204" width="22" height="22" rx="4"
                      className="stroke-muted/45" strokeWidth={1.5} />
            ))}
            {/* barcode */}
            {Array.from({ length: 22 }, (_, i) => (
                <rect key={i} x={318 + i * 5.5} y="196" width={i % 3 === 0 ? 3 : 1.5} height="40"
                      className="fill-muted/50" />
            ))}
            {/* signature line */}
            <path d="M44 252c20-14 30 8 50-4s26-6 46 0" className="stroke-muted/50" strokeWidth={2} strokeLinecap="round" />
            <Hit x={154} y={68} w={166} h={34} d="0s" />
            <Hit x={154} y={100} w={136} h={34} d="0.5s" />
            <Hit x={154} y={132} w={156} h={34} d="1s" />
            <Hit x={312} y={190} w={130} h={52} d="1.6s" />
        </>
    );
}

/* ---------- add a new document here ---------- */

type Doc = {
    id: string;
    label: string;
    chips: [string, string, string];
    Behind?: () => ReactElement;
    Body: () => ReactElement;
};

const DOCS: Doc[] = [
    { id: 'id',       label: 'ID Card',         chips: ['ID ✓', 'MRZ ✓', '99.9%'],               Body: IdBody },
    { id: 'passport', label: 'Passport',        chips: ['PASSPORT ✓', 'MRZ ✓', '99.9%'],         Body: PassportBody, Behind: PassportBehind },
    { id: 'license',  label: "Driver's License", chips: ['LICENSE ✓', 'BARCODE ✓', '99.9%'],     Body: LicenseBody },
];

const CHIP_POS = [
    { cls: 'left-0 top-[16%] sm:-left-6',   delay: '0s' },
    { cls: 'right-0 top-[52%] sm:-right-6', delay: '-1.5s' },
    { cls: 'left-6 bottom-12 sm:left-12',   delay: '-3s' },
];

/* ---------- the component ---------- */

export default function DocumentScan() {
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const clipId = `doc-clip-${uid}`;
    const beamId = `doc-beam-${uid}`;

    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const doc = DOCS[index];
    const { Body, Behind } = doc;

    useEffect(() => {
        if (paused) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const id = window.setTimeout(() => setIndex((v) => (v + 1) % DOCS.length), INTERVAL);
        return () => window.clearTimeout(id);
    }, [index, paused]);

    return (
        <div
            className="mx-auto w-full max-w-md"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
        >
            <div className="relative">
                {/* glow */}
                <div aria-hidden="true" className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-accent/20 blur-3xl" />

                <svg
                    viewBox="0 0 480 320"
                    role="img"
                    aria-label={`${doc.label} scan`}
                    className="w-full animate-float overflow-visible motion-reduce:animate-none"
                    fill="none"
                >
                    <defs>
                        <clipPath id={clipId}>
                            <rect x="20" y="30" width="440" height="260" rx="20" />
                        </clipPath>
                        <linearGradient id={beamId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" style={{ stopColor: 'var(--color-accent)', stopOpacity: 0 }} />
                            <stop offset="1" style={{ stopColor: 'var(--color-accent)', stopOpacity: 0.4 }} />
                        </linearGradient>
                    </defs>

                    {/* everything inside this group is replayed on each document change */}
                    <g key={doc.id}>
                        <g className="animate-doc-in motion-reduce:animate-none">
                            {Behind && <Behind />}
                            <rect x="20" y="30" width="440" height="260" rx="20" className="fill-panel" />
                            <rect x="20" y="30" width="440" height="260" rx="20" className="fill-accent/5" />

                            <g clipPath={`url(#${clipId})`}>
                                <Body />

                                {/* scan beam */}
                                <g className="motion-reduce:hidden">
                                    <g className="animate-scan-y">
                                        <rect x="20" y="-20" width="440" height="50" fill={`url(#${beamId})`} />
                                        <rect x="20" y="30" width="440" height="2.5" className="fill-accent"
                                              style={{ filter: 'drop-shadow(0 0 6px var(--color-accent))' }} />
                                    </g>
                                </g>
                            </g>
                        </g>

                        {/* outline draws itself */}
                        <rect
                            x="20" y="30" width="440" height="260" rx="20"
                            pathLength={1} strokeDasharray={1} strokeWidth={2.5}
                            className="animate-draw stroke-accent motion-reduce:animate-none"
                        />
                    </g>

                    {/* scanner corner brackets (stay while documents change) */}
                    {[
                        'M4 50V22a14 14 0 0 1 14-14h28',
                        'M434 8h28a14 14 0 0 1 14 14v28',
                        'M476 270v28a14 14 0 0 1-14 14h-28',
                        'M46 312H18a14 14 0 0 1-14-14v-28',
                    ].map((d, i) => (
                        <path
                            key={i} d={d} strokeWidth={4} strokeLinecap="round"
                            style={{ animationDelay: `${i * 0.25}s` }}
                            className="animate-blink stroke-accent motion-reduce:animate-none"
                        />
                    ))}
                </svg>

                {/* result chips change with the document */}
                {doc.chips.map((label, i) => (
                    <span
                        key={`${doc.id}-${i}`}
                        aria-hidden="true"
                        className={`absolute ${CHIP_POS[i].cls} animate-doc-in motion-reduce:animate-none`}
                        style={{ animationDelay: `${0.4 + i * 0.15}s` }}
                    >
                        <span
                            style={{ animationDelay: CHIP_POS[i].delay }}
                            className="block animate-float rounded-full border border-line bg-panel/90 px-3 py-1 font-code text-xs font-semibold text-accent shadow-lg backdrop-blur motion-reduce:animate-none"
                        >
                            {label}
                        </span>
                    </span>
                ))}
            </div>

            {/* dots + current document name */}
            <div className="mt-8 flex flex-col items-center gap-3">
                <div className="flex items-center gap-2">
                    {DOCS.map((d, i) => (
                        <button
                            key={d.id}
                            type="button"
                            aria-label={d.label}
                            aria-current={i === index}
                            onClick={() => setIndex(i)}
                            className={`h-2 rounded-full transition-all duration-300 ${
                                i === index ? 'w-8 bg-accent' : 'w-2 bg-line hover:bg-accent/50'}`}
                        />
                    ))}
                </div>
                <p aria-live="polite" className="text-sm font-semibold text-muted">{doc.label}</p>
            </div>
        </div>
    );
}