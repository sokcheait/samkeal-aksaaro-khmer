import { useState } from 'react';

interface Props {
    src?: string;
    className?: string;
}

export default function Logo({ src = '/logo/logo-mark.png', className = 'size-9' }: Props) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        // fallback mark: a simple "text scan" icon in the accent color
        return (
            <span aria-hidden="true"
                  className={`grid shrink-0 place-items-center rounded-xl bg-accent text-white ${className}`}>
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor"
                     strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M8 12h8M8 9h5M8 15h6" />
                </svg>
            </span>
        );
    }

    return (
        <img src={src} alt="" width={150} height={150} onError={() => setFailed(true)}
             className={`shrink-0 rounded-xl object-contain ${className}`} />
    );
}