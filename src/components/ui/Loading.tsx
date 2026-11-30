// components/ui/Loading.tsx
type LoadingProps = {
    label?: string;
    hint?: string;
    fullscreen?: boolean;
    className?: string;
};

const CSS = `
@keyframes ld-float   { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-9px) } }
@keyframes ld-spin    { to { transform: rotate(360deg) } }
@keyframes ld-spinr   { to { transform: rotate(-360deg) } }
@keyframes ld-glow    { 0%,100% { opacity: .55; transform: scale(1) } 50% { opacity: 1; transform: scale(1.05) } }
@keyframes ld-flow    { to { stroke-dashoffset: -40 } }
@keyframes ld-twinkle { 0%,100% { opacity: .25; transform: scale(.7) } 50% { opacity: 1; transform: scale(1.1) } }
@keyframes ld-atom    { 0%,100% { transform: scale(1) } 50% { transform: scale(1.12) } }
@keyframes ld-dot     { 0%,80%,100% { opacity: .25; transform: translateY(0) } 40% { opacity: 1; transform: translateY(-4px) } }
@keyframes ld-bar     { from { transform: translateX(-100%) } to { transform: translateX(350%) } }

.ld-fb      { transform-box: fill-box; transform-origin: center; }
.ld-float   { animation: ld-float 3.6s ease-in-out infinite; }
.ld-float-2 { animation: ld-float 4.4s ease-in-out infinite -1.5s; }
.ld-ring    { animation: ld-glow 3s ease-in-out infinite; }
.ld-flow    { stroke-dasharray: 6 6; animation: ld-flow 1.6s linear infinite; }
.ld-gear    { animation: ld-spin 6s linear infinite; }
.ld-gear-r  { animation: ld-spinr 4.5s linear infinite; }
.ld-gear-s  { animation: ld-spin 12s linear infinite; }
.ld-star    { animation: ld-twinkle 2.2s ease-in-out infinite; }
.ld-atom    { animation: ld-atom 1.8s ease-in-out infinite; }
.ld-dot     { animation: ld-dot 1.2s ease-in-out infinite; }
.ld-bar     { animation: ld-bar 1.4s ease-in-out infinite; }

@media (prefers-reduced-motion: reduce) {
  .ld-float,.ld-float-2,.ld-ring,.ld-flow,.ld-gear,.ld-gear-r,.ld-gear-s,
  .ld-star,.ld-atom,.ld-dot,.ld-bar { animation: none !important; }
}
`;

const P = {
    dark: '#263238',
    dark2: '#37474f',
    main: '#b36fc9',
    deep: '#8e4aa8',
    light: '#d9b8e6',
    skin: '#e8a58f',
};

const ORBIT = 'M50 160a120 45 0 1 0 240 0a120 45 0 1 0 -240 0';

function Gear({ r = 20, teeth = 8, fill = P.light }: { r?: number; teeth?: number; fill?: string }) {
    const circ = 2 * Math.PI * r;
    const seg = circ / teeth;
    return (
        <>
            <circle r={r} fill="none" stroke={fill} strokeWidth={r * 0.45}
                strokeDasharray={`${seg * 0.55} ${seg * 0.45}`} />
            <circle r={r} fill={fill} />
            <circle r={r * 0.42} fill={P.dark} />
        </>
    );
}

function Illustration() {
    return (
        <svg viewBox="0 0 400 360" className="h-56 w-64 sm:h-64 sm:w-72" aria-hidden="true">
            {/* dark blob */}
            <path className="ld-fb ld-float-2" fill={P.dark}
                d="M150 40C230 10 330 40 360 130C390 220 330 320 230 335C130 350 40 300 30 210C20 130 70 60 150 40Z" />

            {/* glow rings */}
            {[130, 108, 88, 70].map((r, i) => (
                <circle key={r} cx="170" cy="160" r={r} fill={P.main} fillOpacity={0.1 + i * 0.05}
                    className="ld-fb ld-ring" style={{ animationDelay: `${i * 0.25}s` }} />
            ))}

            {/* orbits */}
            <g transform="rotate(-20 170 160)">
                <path d={ORBIT} fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.6" className="ld-flow" />
                <circle r="7" fill={P.light}>
                    <animateMotion dur="5s" repeatCount="indefinite" path={ORBIT} />
                </circle>
            </g>
            <g transform="rotate(35 170 160)">
                <path d={ORBIT} fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.6" className="ld-flow"
                    style={{ animationDirection: 'reverse' }} />
                <circle r="6" fill={P.main}>
                    <animateMotion dur="7s" repeatCount="indefinite" path={ORBIT} keyPoints="1;0" keyTimes="0;1" calcMode="linear" />
                </circle>
            </g>

            {/* bulb */}
            <g className="ld-fb ld-float">
                <path fill="#faf5fc"
                    d="M170 90a70 70 0 0 0 -40 127c8 6 12 14 12 24h56c0-10 4-18 12-24A70 70 0 0 0 170 90z" />
                <ellipse cx="146" cy="120" rx="10" ry="18" fill="#fff" transform="rotate(25 146 120)" />
                {[248, 255, 262].map((y, i) => (
                    <rect key={y} x={146 + i * 3} y={y - 4} width={48 - i * 6} height="6" rx="3" fill={i % 2 ? P.deep : P.main} />
                ))}
                {/* atom */}
                <g className="ld-fb ld-atom">
                    {[[0, -20], [18, -8], [18, 12], [0, 22], [-18, 12], [-18, -8]].map(([x, y], i) => (
                        <circle key={i} cx={170 + x} cy={160 + y} r="12" fill={i % 2 ? P.light : P.main} fillOpacity=".85" />
                    ))}
                    <circle cx="170" cy="160" r="14" fill={P.deep} />
                </g>
            </g>

            {/* gears */}
            <g transform="translate(150 300)"><g className="ld-fb ld-gear"><Gear r={20} teeth={8} /></g></g>
            <g transform="translate(232 290)"><g className="ld-fb ld-gear-r"><Gear r={28} teeth={10} /></g></g>

            {/* outline gears (decorative) */}
            {[[100, 70, 9], [340, 280, 10], [70, 250, 11]].map(([x, y, r], i) => (
                <g key={i} transform={`translate(${x} ${y})`}>
                    <circle className="ld-fb ld-gear-s" r={r} fill="none" stroke="#fff" strokeOpacity=".6"
                        strokeWidth="3" strokeDasharray="3 3" />
                    <circle r={r - 3} fill="none" stroke="#fff" strokeOpacity=".6" />
                </g>
            ))}

            {/* floating VR figure */}
            <g transform="translate(298 112)">
                <g className="ld-fb ld-float" style={{ animationDelay: '-.8s' }}>
                    <rect x="-6" y="30" width="14" height="10" rx="5" fill={P.main} transform="rotate(-35 0 35)" />
                    <rect x="32" y="30" width="14" height="10" rx="5" fill={P.main} transform="rotate(35 40 35)" />
                    <rect x="6" y="28" width="28" height="46" rx="9" fill={P.dark2} />
                    <rect x="9" y="74" width="10" height="38" rx="5" fill="#455a64" transform="rotate(8 14 74)" />
                    <rect x="22" y="74" width="10" height="42" rx="5" fill="#455a64" transform="rotate(-6 27 74)" />
                    <rect x="6" y="108" width="14" height="8" rx="4" fill={P.dark} />
                    <rect x="22" y="112" width="14" height="8" rx="4" fill={P.dark} />
                    <circle cx="20" cy="16" r="11" fill={P.skin} />
                    <path d="M8 12a12 12 0 0 1 24 0v-2H8z" fill={P.main} />
                    <rect x="8" y="13" width="24" height="9" rx="4" fill={P.dark2} />
                </g>
            </g>

            {/* sparkles */}
            {[[280, 70, 0], [330, 60, .6], [60, 180, 1.1], [310, 230, .3], [120, 330, .9], [200, 60, 1.5]].map(([x, y, d], i) => (
                <path key={i} d={`M${x} ${y - 7}v14M${x - 7} ${y}h14`} stroke={P.main} strokeWidth="2" strokeLinecap="round"
                    className="ld-fb ld-star" style={{ animationDelay: `${d}s` }} />
            ))}
        </svg>
    );
}

export default function Loading({
    label = 'Loading…',
    hint,
    fullscreen = false,
    className = '',
}: LoadingProps) {
    return (
        <div
            role="status"
            aria-live="polite"
            className={`flex flex-col items-center justify-center gap-4 text-center ${
                fullscreen ? 'min-h-screen bg-page' : 'p-10'
            } ${className}`}
        >
            <style>{CSS}</style>
            <Illustration />

            <div className="flex items-center text-sm font-medium text-muted">
                <span>{label.replace(/…$/, '')}</span>
                {[0, 1, 2].map((i) => (
                    <span key={i} className="ld-dot" style={{ animationDelay: `${i * 0.15}s` }}>.</span>
                ))}
            </div>

            <div className="h-1.5 w-44 overflow-hidden rounded-full bg-line">
                <div className="ld-bar h-full w-1/3 rounded-full" style={{ background: P.main }} />
            </div>

            {hint && <p className="max-w-xs text-xs text-muted">{hint}</p>}
        </div>
    );
}