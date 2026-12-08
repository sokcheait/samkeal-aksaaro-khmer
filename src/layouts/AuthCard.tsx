import { useEffect, useState, type ReactNode } from 'react';
import { useT, type Key } from '../hooks/i18n';
import { withBase } from '../lib/base';

const POINTS = [
    { title: 'register.p1.title', text: 'register.p1.text' },
    { title: 'register.p2.title', text: 'register.p2.text' },
    { title: 'register.p3.title', text: 'register.p3.text' },
    { title: 'register.p4.title', text: 'register.p4.text' },
    { title: 'register.p5.title', text: 'register.p5.text' },
    { title: 'register.p6.title', text: 'register.p6.text' },
    { title: 'register.p7.title', text: 'register.p7.text' },
    { title: 'register.p8.title', text: 'register.p8.text' },
    { title: 'register.p9.title', text: 'register.p9.text' },
    { title: 'register.p10.title', text: 'register.p10.text' },
] as const;

const VISIBLE = 3; // how many points are shown at once

const CYCLE_MS = 3000; // keep in sync with .auth-fill duration

/* Animations are defined here so the component works without touching tailwind.config.
   They are switched off for people who prefer reduced motion. */
const CSS = `
    @keyframes auth-pop    { from { opacity: 0; transform: translateY(24px) scale(.85) rotate(-3deg); } to { opacity: 1; transform: none; } }
    @keyframes auth-float  { 0%, 100% { transform: translateY(0) rotate(-1deg); } 50% { transform: translateY(-14px) rotate(1.5deg); } }
    @keyframes auth-shadow { 0%, 100% { transform: scaleX(1);   opacity: .25; } 50% { transform: scaleX(.7); opacity: .12; } }
    @keyframes auth-rise   { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
    @keyframes auth-slide  { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: none; } }
    @keyframes auth-blob   { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(18px, 14px) scale(1.2); } }
    @keyframes auth-ring   { 0% { transform: scale(.8); opacity: .5; } 100% { transform: scale(1.5); opacity: 0; } }
    @keyframes auth-fill   { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes auth-sheen  { from { transform: translateX(-120%) skewX(-20deg); } to { transform: translateX(320%) skewX(-20deg); } }
    .auth-pop    { animation: auth-pop .8s cubic-bezier(.2,.9,.3,1.2) both; }
    .auth-float  { animation: auth-float 5s ease-in-out .8s infinite; }
    .auth-shadow { animation: auth-shadow 5s ease-in-out .8s infinite; }
    .auth-rise   { animation: auth-rise .6s ease-out both; }
    .auth-slide  { animation: auth-slide .6s ease-out both; }
    .auth-blob   { animation: auth-blob 9s ease-in-out infinite; }
    .auth-ring   { animation: auth-ring 3.5s ease-out infinite; }
    .auth-fill   { transform-origin: left; animation: auth-fill 3s linear both; }
    .auth-sheen  { animation: auth-sheen 1.1s ease-out both; }
    @media (prefers-reduced-motion: reduce) {
        .auth-pop, .auth-float, .auth-shadow, .auth-rise, .auth-slide,
        .auth-blob, .auth-ring, .auth-fill, .auth-sheen { animation: none; }
    }`;

interface Props {
    headline: Key;
    intro: Key;
    children: ReactNode;
}

/** Split card shared by Login and Register: illustration + text on the left, form (children) on the right. Stacks on mobile. */
export default function AuthCard({ headline, intro, children }: Props) {
    const t = useT();
    const delay = (s: number) => ({ animationDelay: `${s}s` });

    // Index of the highlighted point; advances automatically every CYCLE_MS.
    const [active, setActive] = useState(0);

    useEffect(() => {
        const id = setInterval(() => setActive(a => (a + 1) % POINTS.length), CYCLE_MS);
        return () => clearInterval(id);
    }, [active]); // restarting on `active` keeps the timer in step after a hover

    // Show VISIBLE points at a time; the window moves on when `active` passes its last item.
    // The last page wraps around to the start so there are always VISIBLE cards on screen.
    const count = Math.min(VISIBLE, POINTS.length);
    const page = Math.floor(active / count);
    const shown = Array.from({ length: count }, (_, k) => (page * count + k) % POINTS.length);

    return (
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-line bg-panel shadow-xl md:grid-cols-2">
            <style>{CSS}</style>

            {/* Left: image + text */}
            <aside className="relative flex flex-col items-center justify-center gap-3 overflow-hidden bg-accent/10 p-6 md:gap-4">
                <span aria-hidden="true" className="auth-blob pointer-events-none absolute -left-12 -top-12 h-44 w-44 rounded-full bg-accent/15 blur-3xl" />
                <span aria-hidden="true" className="auth-blob pointer-events-none absolute -bottom-12 -right-12 h-44 w-44 rounded-full bg-accent/10 blur-3xl" style={delay(-4)} />

                {/* image: pops in, then floats; pulse rings and a shadow sit behind/under it */}
                <div className="auth-pop relative grid place-items-center">
                    <span aria-hidden="true" className="auth-ring absolute inset-6 rounded-full border-2 border-accent/40" />
                    <span aria-hidden="true" className="auth-ring absolute inset-6 rounded-full border-2 border-accent/30" style={delay(1.7)} />
                    <img src={withBase('/images/reset-password-amico.png')} alt="" aria-hidden="true"
                        className="auth-float relative h-40 w-40 object-contain drop-shadow-lg md:h-40 md:w-40 [@media(min-height:820px)]:md:h-56 [@media(min-height:820px)]:md:w-56" />
                    <span aria-hidden="true" className="auth-shadow absolute -bottom-1 h-3 w-24 rounded-full bg-black blur-md" />
                </div>

                <div className="relative space-y-2 text-center">
                    <p className="auth-rise text-xs font-semibold uppercase tracking-widest text-accent" style={delay(0.3)}>{t('register.eyebrow')}</p>
                    <h1 className="auth-rise text-xl font-bold leading-snug tracking-tight md:text-2xl" style={delay(0.4)}>{t(headline)}</h1>
                    <p className="auth-rise text-sm leading-relaxed text-muted" style={delay(0.5)}>{t(intro)}</p>
                </div>

                <ul className="relative hidden w-full space-y-2 [@media(min-height:760px)]:md:block">
                    {shown.map((idx, k) => {
                        const p = POINTS[idx];
                        const on = idx === active;
                        return (
                            <li key={`${page}-${idx}`}
                                onMouseEnter={() => setActive(idx)}
                                className={`auth-slide relative flex items-start gap-3 overflow-hidden rounded-2xl border p-2.5 transition-all duration-500 ease-out motion-reduce:transition-none
                                    ${on
                                        ? 'translate-x-2 border-accent/40 bg-panel shadow-lg'
                                        : 'translate-x-0 border-transparent bg-panel/60 opacity-80 shadow-sm'}`}
                                style={delay((page === 0 ? 0.7 : 0) + k * 0.15)}>

                                {/* accent edge on the left */}
                                <span aria-hidden="true"
                                      className={`absolute inset-y-0 left-0 w-1 rounded-full bg-accent transition-opacity duration-500 ${on ? 'opacity-100' : 'opacity-0'}`} />

                                {/* light sheen sweeping left → right when activated */}
                                {on && (
                                    <span key={`sheen-${active}`} aria-hidden="true"
                                          className="auth-sheen pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-linear-to-r from-transparent via-accent/20 to-transparent" />
                                )}

                                <span aria-hidden="true"
                                      className={`relative mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold transition-all duration-500
                                          ${on ? 'scale-110 bg-accent text-white shadow-md' : 'bg-accent/20 text-accent'}`}>✓</span>

                                <div className="relative">
                                    <p className={`text-sm font-semibold transition-colors duration-500 ${on ? 'text-accent' : ''}`}>{t(p.title)}</p>
                                    <p className="text-xs leading-relaxed text-muted">{t(p.text)}</p>
                                </div>

                                {/* progress bar filling left → right */}
                                {/* {on && (
                                    <span key={`bar-${active}`} aria-hidden="true"
                                          className="auth-fill absolute bottom-0 left-0 h-0.5 w-full bg-accent" />
                                )} */}
                            </li>
                        );
                    })}
                </ul>

                <p className="auth-rise relative hidden text-center text-xs leading-relaxed text-muted [@media(min-height:900px)]:md:block" style={delay(1.2)}>{t('register.note')}</p>
            </aside>

            {/* Right: form content */}
            <div className="auth-rise p-5 md:p-6" style={delay(0.2)}>{children}</div>
        </div>
    );
}