const PATHS = {
    dashboard: 'M3 3h7v9H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 16h7v5H3z',
    card: 'M3 6h18v12H3z M7 10h4 M7 14h6 M15 10h2',
    passport: 'M6 3h12v18H6z M12 7.5a2.5 2.5 0 1 0 .001 0 M9 16h6',
    scan: 'M4 8V5a1 1 0 0 1 1-1h3 M16 4h3a1 1 0 0 1 1 1v3 M20 16v3a1 1 0 0 1-1 1h-3 M8 20H5a1 1 0 0 1-1-1v-3 M4 12h16',
    key: 'M8 14a4 4 0 1 1 3.9-5H21v3h-2v2h-3v-2h-4.1A4 4 0 0 1 8 14z',
    palette: 'M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.2-1.6-.4-1 .2-2.1 1.4-2.1H17a4 4 0 0 0 4-4c0-5-4-10.3-9-10.3z M7.5 11h.01 M10 7.5h.01 M14.5 7.5h.01 M17 11h.01',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
            className="size-4.5 shrink-0 fill-none stroke-current">
        <path d={PATHS[name]} />
        </svg>
    );
}