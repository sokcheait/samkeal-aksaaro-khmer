import { useEffect, useRef, useState } from 'react';
import { STYLES, type StyleId } from '../../hooks/util';
import { Icon } from './Icons';

export default function StylePicker({ value, onChange }: { value: StyleId; onChange: (s: StyleId) => void }) {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);

  // close on outside click or Escape
    useEffect(() => {
        if (!open) return;
        const onDown = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('pointerdown', onDown);
        document.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
    }, [open]);

return (
    <div ref={box} className="relative">
        <button type="button" aria-label="Change style" aria-expanded={open} title="Style"
                onClick={() => setOpen((o) => !o)}
                className="grid size-9 place-items-center rounded-lg border border-line bg-panel text-muted transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-accent">
            <Icon name="palette" />
        </button>

        {open && (
            <div role="listbox" aria-label="Style"
                className="absolute right-0 z-20 mt-2 w-67.5 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-panel p-3 shadow-lg">
            <p className="mb-2 px-1 font-code text-[10px] font-bold uppercase tracking-widest text-muted">Style</p>
            <div className="grid grid-cols-3 gap-2">
                {STYLES.map((s) => (
                <button key={s.id} type="button" role="option" aria-selected={s.id === value}
                        onClick={() => { onChange(s.id); setOpen(false); }}
                        className="rounded-xl border border-line p-1.5 text-center text-[11px] font-medium text-muted transition-colors hover:border-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-accent aria-selected:border-accent aria-selected:bg-accent-soft aria-selected:text-accent">
                    <span className="relative mb-1 block h-9 overflow-hidden rounded-lg border border-line"
                        style={{ background: s.sw[0] }}>
                    <span className="absolute inset-x-1.5 top-1.5 h-3 rounded" style={{ background: s.sw[1] }} />
                    <span className="absolute bottom-1.5 left-1.5 h-2 w-7 rounded-full" style={{ background: s.sw[2] }} />
                    </span>
                    {s.label}
                </button>
                ))}
            </div>
            </div>
        )}
    </div>
);
}