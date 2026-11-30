import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';

/** Crop area as fractions (0 to 1) of the image, so it stays correct when the image is resized. */
export interface CropRect { x: number; y: number; w: number; h: number }

type Mode = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const MIN = 0.05; // smallest allowed side: 5% of the image
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Move or resize the rectangle by a pointer delta (dx, dy are fractions of the image). */
function apply(mode: Mode, r: CropRect, dx: number, dy: number): CropRect {
    if (mode === 'move') {
        return { ...r, x: clamp(r.x + dx, 0, 1 - r.w), y: clamp(r.y + dy, 0, 1 - r.h) };
    }
    let x1 = r.x, y1 = r.y, x2 = r.x + r.w, y2 = r.y + r.h;
    if (mode.includes('w')) x1 = clamp(x1 + dx, 0, x2 - MIN);
    if (mode.includes('e')) x2 = clamp(x2 + dx, x1 + MIN, 1);
    if (mode.includes('n')) y1 = clamp(y1 + dy, 0, y2 - MIN);
    if (mode.includes('s')) y2 = clamp(y2 + dy, y1 + MIN, 1);
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

// handle position and cursor for each resize mode
const HANDLES: { mode: Mode; pos: string; cursor: string }[] = [
    { mode: 'nw', pos: 'left-0 top-0 -translate-x-1/2 -translate-y-1/2', cursor: 'nwse-resize' },
    { mode: 'n',  pos: 'left-1/2 top-0 -translate-x-1/2 -translate-y-1/2', cursor: 'ns-resize' },
    { mode: 'ne', pos: 'right-0 top-0 translate-x-1/2 -translate-y-1/2', cursor: 'nesw-resize' },
    { mode: 'e',  pos: 'right-0 top-1/2 translate-x-1/2 -translate-y-1/2', cursor: 'ew-resize' },
    { mode: 'se', pos: 'right-0 bottom-0 translate-x-1/2 translate-y-1/2', cursor: 'nwse-resize' },
    { mode: 's',  pos: 'left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2', cursor: 'ns-resize' },
    { mode: 'sw', pos: 'left-0 bottom-0 -translate-x-1/2 translate-y-1/2', cursor: 'nesw-resize' },
    { mode: 'w',  pos: 'left-0 top-1/2 -translate-x-1/2 -translate-y-1/2', cursor: 'ew-resize' },
];

interface Props {
    src: string;
    alt: string;
    /** Called on load and on every change. Wrap it in useCallback in the parent. */
    onChange: (rect: CropRect, img: HTMLImageElement) => void;
}

export default function ImageCropper({ src, alt, onChange }: Props) {
    const imgRef = useRef<HTMLImageElement>(null);
    const drag = useRef<{ mode: Mode; x: number; y: number; start: CropRect } | null>(null);
    const [rect, setRect] = useState<CropRect>({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 });

    // tell the parent about every change
    useEffect(() => {
        if (imgRef.current) onChange(rect, imgRef.current);
    }, [rect, onChange]);

    const down = (mode: Mode) => (e: PointerEvent<HTMLElement>) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { mode, x: e.clientX, y: e.clientY, start: rect };
    };

    const move = (e: PointerEvent<HTMLElement>) => {
        const d = drag.current;
        const img = imgRef.current;
        if (!d || !img) return;
        const b = img.getBoundingClientRect();
        if (!b.width || !b.height) return;
        setRect(apply(d.mode, d.start, (e.clientX - d.x) / b.width, (e.clientY - d.y) / b.height));
    };

    const up = () => { drag.current = null; };

    return (
        // touch-none: stops the page from scrolling while a finger drags the box
        <div className="relative inline-block max-w-full touch-none select-none overflow-hidden rounded-lg">
            <img ref={imgRef} src={src} alt={alt} draggable={false}
                 onLoad={() => imgRef.current && onChange(rect, imgRef.current)}
                 className="block max-h-96 w-auto max-w-full" />

            <div
                onPointerDown={down('move')} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                className="absolute cursor-move border-2 border-white"
                style={{
                    left: `${rect.x * 100}%`,
                    top: `${rect.y * 100}%`,
                    width: `${rect.w * 100}%`,
                    height: `${rect.h * 100}%`,
                    boxShadow: '0 0 0 9999px rgba(0,0,0,.55)', // darkens everything outside the box
                }}>
                {/* rule-of-thirds guides */}
                <span className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/40" />
                <span className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/40" />
                <span className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/40" />
                <span className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/40" />

                {HANDLES.map((h) => (
                    <span key={h.mode}
                          onPointerDown={down(h.mode)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                          style={{ cursor: h.cursor }}
                          className={`absolute grid size-6 place-items-center ${h.pos}`}>
                        <span className="size-3 rounded-sm border border-black/40 bg-white shadow" />
                    </span>
                ))}
            </div>
        </div>
    );
}