import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, PointerEvent, ReactNode } from 'react';
import ImageCropper, { type CropRect } from '../../components/common/ImageCropper';
import { ENDPOINTS } from '../../endpoints';
import type { OcrResponse } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { useCopy, extraFields, curlSample } from '../../hooks/util';
import { Button } from '../../components/ui/primitives';

const MAX_MB = 10;
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];

const TABS = ['Text lines', 'Fields', 'Code'] as const;
type Tab = (typeof TABS)[number];

// a line can be a plain string or an object like { text: '...' }
const lineText = (l: unknown): string =>
    typeof l === 'string' ? l : (l as { text?: string })?.text ?? JSON.stringify(l);

const empty = 'grid min-h-40 place-items-center px-4 text-center text-sm text-muted';

// keyframes for the scanner; kept here so the page works without touching your CSS or Tailwind config
const CSS = `
@keyframes ocr-sweep {
  0% { transform: translateY(-100%); opacity: 0 }
  12% { opacity: 1 }
  88% { opacity: 1 }
  100% { transform: translateY(0); opacity: 0 }
}
@keyframes ocr-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
.ocr-sweep { animation: ocr-sweep 1.8s ease-in-out infinite }
.ocr-bob { animation: ocr-bob 1.2s ease-in-out infinite }
@media (prefers-reduced-motion: reduce) { .ocr-sweep, .ocr-bob { animation: none; opacity: .6 } }`;

/** Four viewfinder corners. They tighten when a file is dragged over the drop area. */
function Brackets({ tight }: { tight: boolean }) {
    const base = `pointer-events-none absolute size-6 border-accent transition-all duration-200 motion-reduce:transition-none ${
        tight ? 'm-4' : 'm-2.5'
    }`;
    return (
        <>
            <span aria-hidden="true" className={`${base} left-0 top-0 rounded-tl-xl border-l-2 border-t-2`} />
            <span aria-hidden="true" className={`${base} right-0 top-0 rounded-tr-xl border-r-2 border-t-2`} />
            <span aria-hidden="true" className={`${base} bottom-0 left-0 rounded-bl-xl border-b-2 border-l-2`} />
            <span aria-hidden="true" className={`${base} bottom-0 right-0 rounded-br-xl border-b-2 border-r-2`} />
        </>
    );
}

/** The moving scan line with a glow and a fading trail behind it. */
function ScanBeam() {
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden text-accent">
            <div className="absolute inset-0 bg-accent opacity-10" />
            <div className="ocr-sweep absolute inset-0">
                <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-accent opacity-30" />
                <div
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-accent"
                    style={{ boxShadow: '0 0 16px 3px currentColor' }}
                />
            </div>
        </div>
    );
}

/** Cut the selected area out of the image at its real (natural) resolution. */
async function cropToFile(img: HTMLImageElement, r: CropRect, original: File): Promise<File> {
    const sx = Math.round(r.x * img.naturalWidth);
    const sy = Math.round(r.y * img.naturalHeight);
    const sw = Math.max(1, Math.round(r.w * img.naturalWidth));
    const sh = Math.max(1, Math.round(r.h * img.naturalHeight));

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Cropping is not supported in this browser.');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    const type = original.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.95));
    if (!blob) throw new Error('Could not crop the image.');
    const base = original.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${base}-crop.${type === 'image/png' ? 'png' : 'jpg'}`, { type });
}

function loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read the image.')); };
        img.src = url;
    });
}

/** The photographed object as a (possibly tilted) rectangle, in the image's natural pixels. */
interface Card {
    cx: number; cy: number;  // centre
    w: number; h: number;    // size along its own sides
    angle: number;           // tilt in radians, between -45 and 45 degrees
    bg: string;              // background colour, used to fill anything outside the photo
}

type Pt = [number, number];

function convexHull(pts: Pt[]): Pt[] {
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower: Pt[] = [];
    for (const p of pts) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
        lower.push(p);
    }
    const upper: Pt[] = [];
    for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
        upper.push(p);
    }
    lower.pop();
    upper.pop();
    return lower.concat(upper);
}

/**
 * Find the card (or any document) in the photo, including how much it is tilted.
 * The background is the colour of the image border; anything clearly different from it counts
 * as content. The biggest blobs of content are wrapped in the smallest rectangle that fits,
 * which gives the position, size and angle. Returns null when nothing sensible is found
 * (busy background, or the document already fills the photo), so the original is kept.
 */
function detectCard(img: HTMLImageElement): Card | null {
    const scale = Math.min(1, 480 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    if (w < 40 || h < 40) return null;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);

    const gray = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];

    // background level and noise from the outer ring of pixels
    const ring = Math.max(2, Math.round(Math.min(w, h) * 0.02));
    let n = 0, sum = 0, sumSq = 0;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (x < ring || y < ring || x >= w - ring || y >= h - ring) {
                const g = gray[y * w + x];
                n++; sum += g; sumSq += g * g;
            }
        }
    }
    const mean = sum / n;
    const std = Math.sqrt(Math.max(0, sumSq / n - mean * mean));
    const threshold = Math.max(22, std * 2.5);

    // "different from background" mask
    const total = w * h;
    const mask = new Uint8Array(total);
    for (let i = 0; i < total; i++) mask[i] = Math.abs(gray[i] - mean) > threshold ? 1 : 0;

    // connected blobs; tiny ones (dust, specks) are dropped
    const label = new Int32Array(total);
    const stack = new Int32Array(total);
    const sizes: number[] = [0];
    let blobs = 0;
    for (let i = 0; i < total; i++) {
        if (!mask[i] || label[i]) continue;
        blobs++;
        let size = 0, sp = 0;
        stack[sp++] = i;
        label[i] = blobs;
        while (sp) {
            const p = stack[--sp];
            size++;
            const x = p % w;
            if (x > 0 && mask[p - 1] && !label[p - 1]) { label[p - 1] = blobs; stack[sp++] = p - 1; }
            if (x < w - 1 && mask[p + 1] && !label[p + 1]) { label[p + 1] = blobs; stack[sp++] = p + 1; }
            if (p >= w && mask[p - w] && !label[p - w]) { label[p - w] = blobs; stack[sp++] = p - w; }
            if (p < total - w && mask[p + w] && !label[p + w]) { label[p + w] = blobs; stack[sp++] = p + w; }
        }
        sizes.push(size);
    }
    const keep = sizes.map((s) => s >= total * 0.01);

    // outline points: first and last kept pixel of every row and column
    const rowL = new Int32Array(h).fill(-1), rowR = new Int32Array(h).fill(-1);
    const colT = new Int32Array(w).fill(-1), colB = new Int32Array(w).fill(-1);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const l = label[y * w + x];
            if (!l || !keep[l]) continue;
            if (rowL[y] < 0) rowL[y] = x;
            rowR[y] = x;
            if (colT[x] < 0) colT[x] = y;
            colB[x] = y;
        }
    }
    const pts: Pt[] = [];
    for (let y = 0; y < h; y++) if (rowL[y] >= 0) { pts.push([rowL[y], y], [rowR[y] + 1, y]); }
    for (let x = 0; x < w; x++) if (colT[x] >= 0) { pts.push([x, colT[x]], [x, colB[x] + 1]); }
    if (pts.length < 8) return null;
    const hull = convexHull(pts);
    if (hull.length < 3) return null;

    // smallest rectangle around the outline: try the direction of every hull edge
    let best: { a: number; x0: number; x1: number; y0: number; y1: number } | null = null;
    let bestArea = Infinity;
    for (let i = 0; i < hull.length; i++) {
        const p = hull[i], q = hull[(i + 1) % hull.length];
        const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
        const c = Math.cos(a), s = Math.sin(a);
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const [x, y] of hull) {
            const u = x * c + y * s, v = -x * s + y * c;
            if (u < x0) x0 = u;
            if (u > x1) x1 = u;
            if (v < y0) y0 = v;
            if (v > y1) y1 = v;
        }
        const area = (x1 - x0) * (y1 - y0);
        if (area < bestArea) { bestArea = area; best = { a, x0, x1, y0, y1 }; }
    }
    if (!best) return null;

    let { a } = best;
    let rw = best.x1 - best.x0;
    let rh = best.y1 - best.y0;
    const mu = (best.x0 + best.x1) / 2, mv = (best.y0 + best.y1) / 2;
    let cx = mu * Math.cos(a) - mv * Math.sin(a);
    let cy = mu * Math.sin(a) + mv * Math.cos(a);

    // keep the angle within +-45 degrees; turning the frame by 90 degrees swaps width and height
    while (a > Math.PI / 4) { a -= Math.PI / 2; [rw, rh] = [rh, rw]; }
    while (a <= -Math.PI / 4) { a += Math.PI / 2; [rw, rh] = [rh, rw]; }

    // almost straight: use a plain upright box, no resampling needed
    let pad = 0.01;
    if (Math.abs(a) < (1.5 * Math.PI) / 180) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const [x, y] of hull) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
        }
        a = 0; rw = x1 - x0; rh = y1 - y0; cx = (x0 + x1) / 2; cy = (y0 + y1) / 2;
        pad = 0.03;
    }

    // a real card fills most of its rectangle; scattered dark text or patterns on a similar background do not
    let kept = 0;
    for (let l = 1; l < sizes.length; l++) if (keep[l]) kept += sizes[l];
    if (kept < rw * rh * 0.5) return null;

    rw *= 1 + 2 * pad;
    rh *= 1 + 2 * pad;
    const area = (rw * rh) / total;
    if (area < 0.12 || (a === 0 && area > 0.94) || area > 0.98) return null; // not believable, or nothing to trim

    const g = Math.round(mean);
    return { cx: cx / scale, cy: cy / scale, w: rw / scale, h: rh / scale, angle: a, bg: `rgb(${g},${g},${g})` };
}

/** Cut the card out and turn it upright, at the photo's real resolution. */
async function warpToFile(img: HTMLImageElement, c: Card, original: File): Promise<File | null> {
    const cw = Math.max(1, Math.round(c.w));
    const ch = Math.max(1, Math.round(c.h));
    if (cw * ch > 60e6) return null;

    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = c.bg; // anything that falls outside the photo
    ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(cw / 2, ch / 2);
    ctx.rotate(-c.angle);
    ctx.drawImage(img, -c.cx, -c.cy);

    const type = original.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.95));
    if (!blob) return null;
    const base = original.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${base}-crop.${type === 'image/png' ? 'png' : 'jpg'}`, { type });
}

/**
 * How much the content is tilted, in radians (between -45 and 45 degrees), or null when there is no clear direction.
 * Text lines, card borders and printed rules all point the same way, so the strongest direction of the
 * edges in the photo (folded to a quarter turn) is the tilt. Works even when the card fills the photo.
 */
function detectTilt(img: HTMLImageElement): number | null {
    const scale = Math.min(1, 480 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    if (w < 40 || h < 40) return null;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);

    const g = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];

    // edge strength and direction (Sobel), folded to -45..45 degrees and counted in half-degree bins
    const BINS = 180;
    const hist = new Float64Array(BINS);
    let totalW = 0;
    for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
            const i = y * w + x;
            const gx = g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1];
            const gy = g[i + w - 1] + 2 * g[i + w] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - w] - g[i - w + 1];
            const mag = Math.hypot(gx, gy);
            if (mag < 60) continue; // weak texture
            let a = Math.atan2(gy, gx); // direction of the brightness change
            a = ((a % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2); // 0..90 degrees
            if (a > Math.PI / 4) a -= Math.PI / 2;                    // -45..45
            const bin = Math.min(BINS - 1, Math.floor(((a + Math.PI / 4) / (Math.PI / 2)) * BINS));
            hist[bin] += mag * mag;
            totalW += mag * mag;
        }
    }
    if (totalW === 0) return null;

    // the strongest direction, counting a +-2 degree window around each bin
    let bestBin = 0, bestSum = 0;
    for (let b = 0; b < BINS; b++) {
        let s = 0;
        for (let d = -4; d <= 4; d++) s += hist[(b + d + BINS) % BINS];
        if (s > bestSum) { bestSum = s; bestBin = b; }
    }
    if (bestSum / totalW < 0.12) return null; // no clear direction
    return ((bestBin + 0.5) / BINS) * (Math.PI / 2) - Math.PI / 4;
}

/** Turn the whole photo upright by `tilt` and trim the empty corners that turning leaves. */
async function deskewFile(img: HTMLImageElement, tilt: number, original: File): Promise<File | null> {
    const w = img.naturalWidth, h = img.naturalHeight;
    const c = Math.cos(tilt), s = Math.abs(Math.sin(tilt));
    const k = Math.cos(2 * tilt);
    if (k < 0.5) return null;
    // the largest upright box that fits inside the turned photo
    const ow = Math.round((w * c - h * s) / k);
    const oh = Math.round((h * c - w * s) / k);
    if (ow < w * 0.5 || oh < h * 0.5) return null;

    const canvas = document.createElement('canvas');
    canvas.width = ow;
    canvas.height = oh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(ow / 2, oh / 2);
    ctx.rotate(-tilt);
    ctx.drawImage(img, -w / 2, -h / 2);

    const type = original.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.95));
    if (!blob) return null;
    const base = original.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${base}-crop.${type === 'image/png' ? 'png' : 'jpg'}`, { type });
}

/**
 * Straighten and crop the photo. First look for a card that stands out from the background.
 * If there is none (it fills the photo, or is close in colour to the table), only turn the photo
 * upright when it is clearly tilted. Returns null when the original should be kept.
 */
async function autoCropFile(file: File): Promise<File | null> {
    const img = await loadImage(file);
    const card = detectCard(img);
    if (card) return warpToFile(img, card, file);

    const tilt = detectTilt(img);
    const deg = tilt === null ? 0 : Math.abs((tilt * 180) / Math.PI);
    return tilt !== null && deg >= 1 && deg <= 20 ? deskewFile(img, tilt, file) : null;
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
    return (
        <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
                className="flex w-fit items-center gap-2.5 rounded-full text-left text-xs text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            <span aria-hidden="true"
                  className={`flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors motion-reduce:transition-none ${
                      checked ? 'border-accent bg-accent' : 'border-line bg-page'}`}>
                <span className={`mx-0.5 size-3.5 rounded-full shadow transition-all motion-reduce:transition-none ${
                    checked ? 'translate-x-4 bg-white' : 'translate-x-0 bg-muted'}`} />
            </span>
            <span>{label}</span>
        </button>
    );
}

type EditOp =
    | 'rotate-left' | 'rotate-right' | 'flip' | 'flip-v'
    | 'enhance' | 'gray' | 'bw' | 'invert' | 'sharpen';

const GEOMETRY: EditOp[] = ['rotate-left', 'rotate-right', 'flip', 'flip-v'];

const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Grey-scale the image and stretch its contrast so faint text gets darker. Helps with dull photos. */
function enhance(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const pixels = ctx.getImageData(0, 0, w, h);
    const d = pixels.data;
    const hist = new Uint32Array(256);
    for (let i = 0; i < d.length; i += 4) {
        const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
        d[i] = d[i + 1] = d[i + 2] = g;
        hist[g]++;
    }
    // ignore the darkest and lightest 1% so one bright or dark speck does not flatten the result
    const cut = w * h * 0.01;
    let lo = 0, hi = 255, acc = 0;
    while (lo < 255 && (acc += hist[lo]) < cut) lo++;
    acc = 0;
    while (hi > 0 && (acc += hist[hi]) < cut) hi--;
    if (hi - lo >= 20) {
        const scale = 255 / (hi - lo);
        for (let i = 0; i < d.length; i += 4) {
            const v = (d[i] - lo) * scale;
            d[i] = d[i + 1] = d[i + 2] = clamp255(v);
        }
    }
    ctx.putImageData(pixels, 0, 0);
}

/** Filters that keep the image size: grey, black and white, invert, sharpen. */
function pixelEdit(ctx: CanvasRenderingContext2D, w: number, h: number, op: EditOp) {
    const pixels = ctx.getImageData(0, 0, w, h);
    const d = pixels.data;

    if (op === 'gray') {
        for (let i = 0; i < d.length; i += 4) {
            d[i] = d[i + 1] = d[i + 2] = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
        }
    } else if (op === 'invert') {
        for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }
    } else if (op === 'bw') {
        // Otsu's method: pick the grey level that best separates dark text from light paper
        const hist = new Uint32Array(256);
        const grey = new Uint8Array(w * h);
        for (let i = 0, p = 0; i < d.length; i += 4, p++) {
            const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
            grey[p] = g; hist[g]++;
        }
        const total = w * h;
        let sumAll = 0;
        for (let t = 0; t < 256; t++) sumAll += t * hist[t];
        let wB = 0, sumB = 0, best = 0, level = 128;
        for (let t = 0; t < 256; t++) {
            wB += hist[t];
            if (!wB) continue;
            const wF = total - wB;
            if (!wF) break;
            sumB += t * hist[t];
            const diff = sumB / wB - (sumAll - sumB) / wF;
            const between = wB * wF * diff * diff;
            if (between > best) { best = between; level = t; }
        }
        for (let i = 0, p = 0; i < d.length; i += 4, p++) {
            const v = grey[p] > level ? 255 : 0;
            d[i] = d[i + 1] = d[i + 2] = v;
        }
    } else if (op === 'sharpen') {
        const src = new Uint8ClampedArray(d);
        for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
                const i = (y * w + x) * 4;
                for (let c = 0; c < 3; c++) {
                    d[i + c] = clamp255(
                        5 * src[i + c] - src[i + c - 4] - src[i + c + 4] - src[i + c - w * 4] - src[i + c + w * 4]
                    );
                }
            }
        }
    }
    ctx.putImageData(pixels, 0, 0);
}

async function canvasToFile(canvas: HTMLCanvasElement, src: File): Promise<File> {
    const type = src.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.95));
    if (!blob) throw new Error('Could not edit the image.');
    const base = src.name.replace(/\.[^.]+$/, '').replace(/-(edit|crop)$/, '');
    return new File([blob], `${base}-edit.${type === 'image/png' ? 'png' : 'jpg'}`, { type });
}

/** Apply one edit at the image's real resolution and return it as a new file. */
async function editFile(src: File, op: EditOp): Promise<File> {
    const img = await loadImage(src);
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const turn = op === 'rotate-left' || op === 'rotate-right';

    const canvas = document.createElement('canvas');
    canvas.width = turn ? ih : iw;
    canvas.height = turn ? iw : ih;
    const ctx = canvas.getContext('2d', { willReadFrequently: !GEOMETRY.includes(op) });
    if (!ctx) throw new Error('Editing is not supported in this browser.');

    if (op === 'rotate-right') { ctx.translate(ih, 0); ctx.rotate(Math.PI / 2); }
    else if (op === 'rotate-left') { ctx.translate(0, iw); ctx.rotate(-Math.PI / 2); }
    else if (op === 'flip') { ctx.translate(iw, 0); ctx.scale(-1, 1); }
    else if (op === 'flip-v') { ctx.translate(0, ih); ctx.scale(1, -1); }
    ctx.drawImage(img, 0, 0);
    if (op === 'enhance') enhance(ctx, canvas.width, canvas.height);
    else if (!GEOMETRY.includes(op)) pixelEdit(ctx, canvas.width, canvas.height, op);

    return canvasToFile(canvas, src);
}

/** Brightness and contrast, both -100..100. Same maths as the CSS filter used for the live preview. */
async function tuneFile(src: File, brightness: number, contrast: number): Promise<File> {
    const img = await loadImage(src);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Editing is not supported in this browser.');
    ctx.drawImage(img, 0, 0);

    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = pixels.data;
    const bf = 1 + brightness / 100;
    const cf = 1 + contrast / 100;
    for (let i = 0; i < d.length; i += 4) {
        d[i] = clamp255((d[i] * bf - 128) * cf + 128);
        d[i + 1] = clamp255((d[i + 1] * bf - 128) * cf + 128);
        d[i + 2] = clamp255((d[i + 2] * bf - 128) * cf + 128);
    }
    ctx.putImageData(pixels, 0, 0);
    return canvasToFile(canvas, src);
}

/** Turn by any angle (degrees). The canvas grows so no corner is cut off; the new corners get the photo's edge colour. */
async function rotateFile(src: File, deg: number): Promise<File> {
    const img = await loadImage(src);
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const rad = (deg * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));

    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(iw * cos + ih * sin);
    canvas.height = Math.ceil(iw * sin + ih * cos);
    if (canvas.width * canvas.height > 60e6) throw new Error('The image is too large to rotate.');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Editing is not supported in this browser.');

    // average colour of the four corners of a small copy: used to fill the empty corners
    const probe = document.createElement('canvas');
    probe.width = probe.height = 64;
    const pctx = probe.getContext('2d', { willReadFrequently: true });
    let fill = '#ffffff';
    if (pctx) {
        pctx.drawImage(img, 0, 0, 64, 64);
        let r = 0, g = 0, b = 0;
        for (const [x, y] of [[0, 0], [63, 0], [0, 63], [63, 63]]) {
            const px = pctx.getImageData(x, y, 1, 1).data;
            r += px[0]; g += px[1]; b += px[2];
        }
        fill = `rgb(${Math.round(r / 4)},${Math.round(g / 4)},${Math.round(b / 4)})`;
    }
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(rad);
    ctx.drawImage(img, -iw / 2, -ih / 2);
    return canvasToFile(canvas, src);
}

/** Resize to a percentage of the current size. */
async function scaleFile(src: File, pct: number): Promise<File> {
    const img = await loadImage(src);
    const w = Math.max(1, Math.round((img.naturalWidth * pct) / 100));
    const h = Math.max(1, Math.round((img.naturalHeight * pct) / 100));
    if (w * h > 60e6) throw new Error('The scaled image would be too large.');
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Editing is not supported in this browser.');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    return canvasToFile(canvas, src);
}

function EditButton({ label, onClick, disabled, children }: {
    label: string; onClick: () => void; disabled: boolean; children: ReactNode;
}) {
    return (
        <button type="button" onClick={onClick} disabled={disabled}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-line bg-panel px-3 text-sm transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line disabled:hover:text-inherit focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}
                 strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
            {label}
        </button>
    );
}

function IconButton({ label, onClick, disabled, children }: {
    label: string; onClick: () => void; disabled?: boolean; children: ReactNode;
}) {
    return (
        <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
                className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-page hover:text-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2}
                 strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
        </button>
    );
}

function Slider({ label, value, onChange, disabled, min = -100, max = 100, unit = '' }: {
    label: string; value: number; onChange: (v: number) => void; disabled: boolean;
    min?: number; max?: number; unit?: string;
}) {
    return (
        <label className="flex items-center gap-3 text-sm">
            <span className="w-24 shrink-0">{label}</span>
            <input type="range" min={min} max={max} step={1} value={value} disabled={disabled}
                   onChange={(e) => onChange(Number(e.target.value))}
                   className="h-2 min-w-0 flex-1 cursor-pointer accent-accent" />
            <span className="w-12 text-right font-code text-xs text-muted">{value}{unit}</span>
        </label>
    );
}

type Tool = 'card' | 'crop' | 'rotate' | 'scale' | 'tune' | 'filter';

const TOOLS: { id: Tool; label: string; icon: ReactNode }[] = [
    {
        id: 'card', label: 'Crop & Straighten', icon: (
            <>
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <circle cx="8" cy="11" r="2" />
                <path d="M13 10h5M13 14h5M5 16c.6-1.6 4.4-1.6 5 0" />
            </>
        ),
    },
    { id: 'crop', label: 'Crop', icon: <path d="M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2" /> },
    { id: 'rotate', label: 'Rotate', icon: <path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" /> },
    { id: 'scale', label: 'Scale', icon: <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /> },
    { id: 'tune', label: 'Finetune', icon: <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" /> },
    {
        id: 'filter', label: 'Filter', icon: (
            <>
                <circle cx="9" cy="9" r="5" />
                <circle cx="15" cy="9" r="5" />
                <circle cx="12" cy="15" r="5" />
            </>
        ),
    },
];

// the crop box ImageCropper starts with; while it is still like this the user has not chosen a crop yet
const isDefaultCrop = (r: CropRect) =>
    Math.abs(r.x - 0.05) < 1e-6 && Math.abs(r.y - 0.05) < 1e-6 && Math.abs(r.w - 0.9) < 1e-6 && Math.abs(r.h - 0.9) < 1e-6;

/** Maps the unit square to a four-sided shape (corners in order: top-left, top-right, bottom-right, bottom-left). */
function squareToQuad(P: Pt[]) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = P;
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    const det = dx1 * dy2 - dx2 * dy1;
    const g = Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9 ? 0 : (dx3 * dy2 - dx2 * dy3) / det;
    const h = Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9 ? 0 : (dx1 * dy3 - dx3 * dy1) / det;
    return {
        a: x1 - x0 + g * x1, b: x3 - x0 + h * x3, c: x0,
        d: y1 - y0 + g * y1, e: y3 - y0 + h * y3, f: y0,
        g, h,
    };
}

/** Cut out the four-sided area (corners as 0..1 fractions of the image) and stretch it to a straight rectangle. */
async function straightenFile(img: HTMLImageElement, q: Pt[], src: File): Promise<File> {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const P: Pt[] = q.map(([x, y]) => [x * iw, y * ih]);

    // the corners must go around the shape without crossing
    let sign = 0;
    for (let i = 0; i < 4; i++) {
        const [ax, ay] = P[i], [bx, by] = P[(i + 1) % 4], [cx, cy] = P[(i + 2) % 4];
        const cr = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
        if (Math.abs(cr) < 1e-6 || (sign && Math.sign(cr) !== sign)) {
            throw new Error('Place the corners in order: 1 top-left, 2 top-right, 3 bottom-right, 4 bottom-left.');
        }
        sign = Math.sign(cr);
    }

    const dist = (p: Pt, r: Pt) => Math.hypot(p[0] - r[0], p[1] - r[1]);
    let W = Math.max(dist(P[0], P[1]), dist(P[3], P[2]));
    let H = Math.max(dist(P[0], P[3]), dist(P[1], P[2]));
    const big = Math.max(W, H);
    if (big > 2400) { W *= 2400 / big; H *= 2400 / big; }
    W = Math.round(W);
    H = Math.round(H);
    if (W < 16 || H < 16) throw new Error('The selected area is too small.');

    const sc = document.createElement('canvas');
    sc.width = iw;
    sc.height = ih;
    const sctx = sc.getContext('2d', { willReadFrequently: true });
    if (!sctx) throw new Error('Editing is not supported in this browser.');
    sctx.drawImage(img, 0, 0);
    const s = sctx.getImageData(0, 0, iw, ih).data;

    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const octx = out.getContext('2d');
    if (!octx) throw new Error('Editing is not supported in this browser.');
    const o = octx.createImageData(W, H);
    const m = squareToQuad(P);

    for (let y = 0; y < H; y++) {
        const v = (y + 0.5) / H;
        for (let x = 0; x < W; x++) {
            const u = (x + 0.5) / W;
            const den = m.g * u + m.h * v + 1;
            const sx = (m.a * u + m.b * v + m.c) / den - 0.5;
            const sy = (m.d * u + m.e * v + m.f) / den - 0.5;
            const x0 = Math.floor(sx), y0 = Math.floor(sy);
            const fx = sx - x0, fy = sy - y0;
            const xa = Math.min(iw - 1, Math.max(0, x0)), xb = Math.min(iw - 1, Math.max(0, x0 + 1));
            const ya = Math.min(ih - 1, Math.max(0, y0)), yb = Math.min(ih - 1, Math.max(0, y0 + 1));
            const i00 = (ya * iw + xa) * 4, i10 = (ya * iw + xb) * 4, i01 = (yb * iw + xa) * 4, i11 = (yb * iw + xb) * 4;
            const j = (y * W + x) * 4;
            for (let c = 0; c < 3; c++) {
                o.data[j + c] =
                    (s[i00 + c] * (1 - fx) + s[i10 + c] * fx) * (1 - fy) +
                    (s[i01 + c] * (1 - fx) + s[i11 + c] * fx) * fy;
            }
            o.data[j + 3] = 255;
        }
    }
    octx.putImageData(o, 0, 0);
    return canvasToFile(out, src);
}

const DEFAULT_QUAD: Pt[] = [[0.04, 0.04], [0.96, 0.04], [0.96, 0.96], [0.04, 0.96]];

/** The four corners of an auto-detected card, as 0..1 fractions of the image. */
function cardCorners(c: Card, img: HTMLImageElement): Pt[] {
    const co = Math.cos(c.angle), si = Math.sin(c.angle);
    const unit = (v: number) => Math.min(1, Math.max(0, v));
    return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Pt[]).map(([sx, sy]) => {
        const x = (sx * c.w) / 2, y = (sy * c.h) / 2;
        return [unit((c.cx + x * co - y * si) / img.naturalWidth), unit((c.cy + x * si + y * co) / img.naturalHeight)] as Pt;
    });
}

/** The photo with four corner handles. Drag them onto the corners of the card. */
function QuadCropper({ src, alt, resetKey, onChange }: {
    src: string;
    alt: string;
    resetKey: number; // change it to run the automatic detection again
    /** Called on load and on every change. Wrap it in useCallback in the parent. */
    onChange: (q: Pt[], img: HTMLImageElement, touched: boolean) => void;
}) {
    const imgRef = useRef<HTMLImageElement>(null);
    const drag = useRef<number | null>(null);
    const touched = useRef(false);
    const [q, setQ] = useState<Pt[]>(DEFAULT_QUAD);

    useEffect(() => {
        if (imgRef.current) onChange(q, imgRef.current, touched.current);
    }, [q, onChange]);

    const detect = () => {
        const img = imgRef.current;
        if (!img || !img.naturalWidth) return;
        touched.current = false;
        let found: Pt[] | null = null;
        try {
            const c = detectCard(img);
            if (c) found = cardCorners(c, img);
        } catch { /* keep the default box */ }
        setQ(found ?? DEFAULT_QUAD);
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(detect, [resetKey]);

    const unit = (v: number) => Math.min(1, Math.max(0, v));
    const move = (e: PointerEvent<HTMLElement>) => {
        const i = drag.current;
        const img = imgRef.current;
        if (i === null || !img) return;
        const b = img.getBoundingClientRect();
        if (!b.width || !b.height) return;
        const p: Pt = [unit((e.clientX - b.left) / b.width), unit((e.clientY - b.top) / b.height)];
        touched.current = true;
        setQ((prev) => prev.map((old, j) => (j === i ? p : old)));
    };
    const up = () => { drag.current = null; };

    return (
        // touch-none: stops the page from scrolling while a finger drags a corner
        <div className="relative inline-block max-w-full touch-none select-none">
            <img ref={imgRef} src={src} alt={alt} draggable={false} onLoad={detect}
                 className="block max-h-96 w-auto max-w-full rounded-lg" />

            <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"
                 className="pointer-events-none absolute inset-0 size-full">
                <path fillRule="evenodd" fill="rgba(0,0,0,.5)"
                      d={`M0 0H1V1H0Z M${q.map((p) => p.join(' ')).join(' L')} Z`} />
                <polygon points={q.map((p) => p.join(',')).join(' ')} fill="none" stroke="white"
                         strokeWidth={2} vectorEffect="non-scaling-stroke" />
            </svg>

            {q.map(([x, y], i) => (
                <span key={i} aria-label={`Corner ${i + 1}`}
                      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); drag.current = i; }}
                      onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                      style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
                      className="absolute grid size-7 -translate-x-1/2 -translate-y-1/2 cursor-move place-items-center rounded-full border-2 border-white bg-accent text-[11px] font-bold text-white shadow">
                    {i + 1}
                </span>
            ))}
        </div>
    );
}

/** Full-screen style editor: tools on the left, options on top, undo / redo, and Done. */
function EditDialog({ source, subject, initialTool = 'card', onApply, onClose }: {
    source: File;
    subject: string;
    initialTool?: Tool;
    onApply: (file: File) => void;
    onClose: () => void;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const [hist, setHist] = useState<{ list: File[]; pos: number }>({ list: [source], pos: 0 });
    const [preview, setPreview] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [tool, setTool] = useState<Tool>(initialTool);

    // crop: pending box, finetune: pending sliders. Both are baked into the image by "Apply", on switching tool, or on Done
    const [cropDirty, setCropDirty] = useState(false);
    const cropRect = useRef<CropRect | null>(null);
    const cropImg = useRef<HTMLImageElement | null>(null);
    const [brightness, setBrightness] = useState(0);
    const [contrast, setContrast] = useState(0);
    const [angle, setAngle] = useState(0);        // free rotation, degrees
    const [scalePct, setScalePct] = useState(100); // resize, percent
    const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

    // crop & straighten: the four corners the user placed, applied by "Apply" (or on Done once a corner was moved)
    const quad = useRef<Pt[] | null>(null);
    const quadImg = useRef<HTMLImageElement | null>(null);
    const [quadTouched, setQuadTouched] = useState(false);
    const [quadReset, setQuadReset] = useState(0);

    const draft = hist.list[hist.pos];
    const canUndo = hist.pos > 0;
    const canRedo = hist.pos < hist.list.length - 1;
    const tuned = brightness !== 0 || contrast !== 0;
    const turned = angle !== 0;
    const scaled = scalePct !== 100;

    // must be stable: ImageCropper calls it from an effect
    const onCrop = useCallback((r: CropRect, img: HTMLImageElement) => {
        cropImg.current = img;
        const chosen = !isDefaultCrop(r);
        cropRect.current = chosen ? r : null;
        setCropDirty(chosen);
    }, []);

    // must be stable: QuadCropper calls it from an effect
    const onQuad = useCallback((q: Pt[], img: HTMLImageElement, touched: boolean) => {
        quad.current = q;
        quadImg.current = img;
        setQuadTouched(touched);
    }, []);

    useEffect(() => {
        const el = ref.current;
        if (el && !el.open) el.showModal();
    }, []);

    useEffect(() => {
        const url = URL.createObjectURL(draft);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [draft]);

    const close = () => ref.current?.close(); // fires onClose, also for Esc

    const push = (f: File) => setHist((s) => ({ list: [...s.list.slice(0, s.pos + 1), f], pos: s.pos + 1 }));

    const discardPending = () => {
        cropRect.current = null;
        setCropDirty(false);
        setBrightness(0);
        setContrast(0);
        setAngle(0);
        setScalePct(100);
        quad.current = null;
        setQuadTouched(false);
    };

    /** Run an async edit with the busy flag and error message handled in one place. */
    const guard = async (fn: () => Promise<void>) => {
        if (busy) return;
        setBusy(true);
        setError(null);
        try {
            await fn();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not edit the image.');
        } finally {
            setBusy(false);
        }
    };

    /** The picture with the pending crop or finetune baked in. */
    const flush = async (): Promise<File> => {
        if (tool === 'card' && quadTouched && quad.current && quadImg.current) {
            return straightenFile(quadImg.current, quad.current, draft);
        }
        if (tool === 'crop' && cropRect.current && cropImg.current) {
            return cropToFile(cropImg.current, cropRect.current, draft);
        }
        if (tool === 'tune' && tuned) return tuneFile(draft, brightness, contrast);
        if (tool === 'rotate' && turned) return rotateFile(draft, angle);
        if (tool === 'scale' && scaled) return scaleFile(draft, scalePct);
        return draft;
    };

    const commit = async () => {
        const f = await flush();
        if (f !== draft) push(f);
        discardPending();
    };

    const run = (op: EditOp) => guard(async () => push(await editFile(draft, op)));
    const apply = () => guard(commit);
    const applyCard = () => guard(async () => {
        if (!quad.current || !quadImg.current) return;
        push(await straightenFile(quadImg.current, quad.current, draft));
        discardPending();
    });
    const choose = (t: Tool) => { if (t !== tool) guard(async () => { await commit(); setTool(t); }); };

    const undo = () => { discardPending(); setHist((s) => ({ ...s, pos: Math.max(0, s.pos - 1) })); };
    const redo = () => { discardPending(); setHist((s) => ({ ...s, pos: Math.min(s.list.length - 1, s.pos + 1) })); };
    const resetAll = () => { discardPending(); setHist({ list: [source], pos: 0 }); };

    const done = () => guard(async () => {
        const f = await flush();
        if (f !== source) onApply(f);
        close();
    });

    return (
        <dialog
            ref={ref}
            aria-labelledby="edit-title"
            onClose={onClose}
            onClick={(e) => { if (e.target === e.currentTarget) close(); }}
            className="m-auto w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-3xl border border-line bg-panel p-0 text-inherit shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm">
            <h2 id="edit-title" className="sr-only">Edit image</h2>

            {/* top bar: reset, undo / redo, close, done */}
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <IconButton label="Reset all changes" onClick={resetAll} disabled={busy || (!canUndo && !canRedo && !cropDirty && !tuned && !turned && !scaled && !quadTouched)}>
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2" />
                </IconButton>
                <div className="flex items-center gap-1 rounded-full border border-line px-1">
                    <IconButton label="Undo" onClick={undo} disabled={busy || !canUndo}>
                        <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />
                    </IconButton>
                    <IconButton label="Redo" onClick={redo} disabled={busy || !canRedo}>
                        <path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />
                    </IconButton>
                </div>
                <div className="flex items-center gap-2">
                    <IconButton label="Close without applying" onClick={close}>
                        <path d="M6 6l12 12M18 6 6 18" />
                    </IconButton>
                    <button type="button" onClick={done} disabled={busy}
                            className="inline-flex h-9 items-center rounded-full bg-accent px-5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                        Done
                    </button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row">
                {/* tools */}
                <div role="tablist" aria-label="Edit tools" aria-orientation="vertical"
                     className="flex shrink-0 gap-2 overflow-x-auto border-b border-line p-3 sm:w-28 sm:flex-col sm:border-b-0 sm:border-r">
                    {TOOLS.map((t) => (
                        <button key={t.id} type="button" role="tab" aria-selected={tool === t.id}
                                onClick={() => choose(t.id)} disabled={busy}
                                className={`flex min-w-20 flex-1 flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-medium transition-colors disabled:cursor-not-allowed sm:flex-none ${
                                    tool === t.id
                                        ? 'border-accent bg-page text-accent'
                                        : 'border-line text-muted hover:border-accent hover:text-accent'}`}>
                            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8}
                                 strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{t.icon}</svg>
                            {t.label}
                        </button>
                    ))}
                </div>

                <div className="min-w-0 flex-1 space-y-3 p-4">
                    {/* options of the chosen tool */}
                    {tool === 'card' && (
                        <div className="space-y-2">
                            <p className="text-sm font-medium">Crop &amp; Straighten ID Card</p>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="min-w-0 flex-1 text-xs text-muted">
                                    Drag the four numbered corners onto the corners of the card: 1 top-left, 2 top-right,
                                    3 bottom-right, 4 bottom-left. Then press Apply.
                                </p>
                                <div className="flex gap-2">
                                    <Button onClick={() => setQuadReset((n) => n + 1)} disabled={busy}>Auto detect</Button>
                                    <Button onClick={applyCard} disabled={busy}>Apply</Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {tool === 'crop' && (
                        <>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Crop options">
                                <EditButton label="Rotate left" onClick={() => run('rotate-left')} disabled={busy}>
                                    <path d="M4 11a8 8 0 1 1 2.3 5.7M4 4v7h7" />
                                </EditButton>
                                <EditButton label="Rotate right" onClick={() => run('rotate-right')} disabled={busy}>
                                    <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
                                </EditButton>
                                <EditButton label="Flip horizontal" onClick={() => run('flip')} disabled={busy}>
                                    <path d="M12 3v18M8 7 3 17h5V7ZM16 7l5 10h-5V7Z" />
                                </EditButton>
                                <EditButton label="Flip vertical" onClick={() => run('flip-v')} disabled={busy}>
                                    <path d="M3 12h18M7 8 17 3v5H7ZM7 16l10 5v-5H7Z" />
                                </EditButton>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-xs text-muted">Drag the box or its handles to choose the area.</p>
                                <Button onClick={apply} disabled={busy || !cropDirty}>Apply crop</Button>
                            </div>
                        </>
                    )}

                    {tool === 'rotate' && (
                        <div className="space-y-3">
                            <Slider label="Angle" value={angle} onChange={setAngle} disabled={busy} min={-45} max={45} unit="°" />
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-xs text-muted">Straighten a tilted photo. Use Crop for 90° turns.</p>
                                <div className="flex gap-2">
                                    <Button onClick={() => setAngle(0)} disabled={busy || !turned}>Reset</Button>
                                    <Button onClick={apply} disabled={busy || !turned}>Apply</Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {tool === 'scale' && (
                        <div className="space-y-3">
                            <Slider label="Size" value={scalePct} onChange={setScalePct} disabled={busy} min={10} max={200} unit="%" />
                            <div className="flex flex-wrap items-center gap-2">
                                {[25, 50, 75, 100, 150, 200].map((p) => (
                                    <Button key={p} onClick={() => setScalePct(p)} disabled={busy}>{p}%</Button>
                                ))}
                            </div>
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-xs text-muted">
                                    {dims
                                        ? `${dims.w} × ${dims.h} px → ${Math.max(1, Math.round((dims.w * scalePct) / 100))} × ${Math.max(1, Math.round((dims.h * scalePct) / 100))} px`
                                        : ''}
                                </p>
                                <Button onClick={apply} disabled={busy || !scaled}>Apply</Button>
                            </div>
                        </div>
                    )}

                    {tool === 'tune' && (
                        <div className="space-y-3">
                            <Slider label="Brightness" value={brightness} onChange={setBrightness} disabled={busy} />
                            <Slider label="Contrast" value={contrast} onChange={setContrast} disabled={busy} />
                            <div className="flex justify-end gap-2">
                                <Button onClick={() => { setBrightness(0); setContrast(0); }} disabled={busy || !tuned}>Reset sliders</Button>
                                <Button onClick={apply} disabled={busy || !tuned}>Apply</Button>
                            </div>
                        </div>
                    )}

                    {tool === 'filter' && (
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Filters">
                            <EditButton label="Enhance" onClick={() => run('enhance')} disabled={busy}>
                                <circle cx="12" cy="12" r="8" />
                                <path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" />
                            </EditButton>
                            <EditButton label="Grayscale" onClick={() => run('gray')} disabled={busy}>
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <path d="M3 21 21 3" />
                            </EditButton>
                            <EditButton label="Black & white" onClick={() => run('bw')} disabled={busy}>
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <path d="M3 3h9v18H3Z" fill="currentColor" />
                            </EditButton>
                            <EditButton label="Sharpen" onClick={() => run('sharpen')} disabled={busy}>
                                <path d="M12 3 3 20h18L12 3ZM12 10v5" />
                            </EditButton>
                            <EditButton label="Invert" onClick={() => run('invert')} disabled={busy}>
                                <path d="M17 4l3 3-3 3M20 7H8a4 4 0 0 0-4 4M7 20l-3-3 3-3M4 17h12a4 4 0 0 0 4-4" />
                            </EditButton>
                        </div>
                    )}

                    {/* picture */}
                    <div className="grid min-h-56 place-items-center overflow-hidden rounded-2xl bg-page p-3">
                        {preview && (tool === 'card' ? (
                            <QuadCropper key={preview} resetKey={quadReset} src={preview} alt={`${subject} to straighten`} onChange={onQuad} />
                        ) : tool === 'crop' ? (
                            <ImageCropper key={preview} src={preview} alt={`${subject} to crop`} onChange={onCrop} />
                        ) : (
                            <img src={preview} alt={`${subject} being edited`}
                                 onLoad={(e) => setDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                                 style={
                                     tool === 'tune'
                                         ? { filter: `brightness(${1 + brightness / 100}) contrast(${1 + contrast / 100})` }
                                         : tool === 'rotate'
                                           ? { transform: `rotate(${angle}deg)` }
                                           : tool === 'scale'
                                             ? { transform: `scale(${Math.min(scalePct, 100) / 100})` }
                                             : undefined
                                 }
                                 className={`max-h-80 w-auto max-w-full rounded-lg object-contain shadow transition-opacity ${busy ? 'opacity-50' : ''}`} />
                        ))}
                    </div>

                    {error && (
                        <p role="alert" className="rounded-xl border border-bad bg-page px-3 py-2 text-sm text-bad">{error}</p>
                    )}
                </div>
            </div>
        </dialog>
    );
}

interface Props {
    endpointId: string;   // id in ENDPOINTS, e.g. 'id-card' or 'passport'
    title: string;        // page heading
    subject: string;      // lower-case noun used in texts, e.g. 'passport'
}

export default function OcrPage({ endpointId, title, subject }: Props) {
    const { token } = useAuth();
    const { copied, copy } = useCopy();
    const endpoint = ENDPOINTS.find((e) => e.id === endpointId);

    const inputRef = useRef<HTMLInputElement>(null);
    const abortRef = useRef<AbortController | null>(null);

    const [file, setFile] = useState<File | null>(null);       // the original upload
    const [working, setWorking] = useState<File | null>(null); // what is scanned (original or cropped)
    const [preview, setPreview] = useState<string | null>(null);
    const [dragging, setDragging] = useState(false);
    const [autoScan, setAutoScan] = useState(true);
    const [autoCrop, setAutoCrop] = useState(true);   // trim the background right after upload
    const [preparing, setPreparing] = useState(false); // auto crop is running
    const [autoCropped, setAutoCropped] = useState(false);
    const [edited, setEdited] = useState(false);       // rotated, flipped or enhanced
    const [editTool, setEditTool] = useState<Tool>('card'); // the tool the popup opens with
    const [editOpen, setEditOpen] = useState(false);   // the edit popup
    const pickId = useRef(0); // lets a newer upload cancel an older one that is still being prepared

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<OcrResponse | null>(null);
    const [tab, setTab] = useState<Tab>('Text lines');
    const [active, setActive] = useState<number | null>(null);

    // always show what is being scanned (the original, or the cropped / edited version)
    const shown = working;
    useEffect(() => {
        if (!shown) { setPreview(null); return; }
        const url = URL.createObjectURL(shown);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [shown]);

    // cancel a running request when leaving the page
    useEffect(() => () => abortRef.current?.abort(), []);

    const scan = async (f: File) => {
        if (!endpoint) {
            setError(`The "${endpointId}" endpoint is not defined in endpoints.ts.`);
            return;
        }
        abortRef.current?.abort(); // a newer scan replaces the older one
        const ac = new AbortController();
        abortRef.current = ac;

        setLoading(true);
        setError(null);
        setResult(null);
        setTab('Text lines');
        try {
            const body = new FormData();
            body.append('image', f);

            let r: Response;
            try {
                r = await fetch(endpoint.path, {
                    method: 'POST',
                    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
                    body,
                    signal: ac.signal,
                });
            } catch {
                if (ac.signal.aborted) return;
                throw new Error('Cannot connect to the server. Please try again.');
            }

            const isJson = (r.headers.get('content-type') ?? '').includes('application/json');
            const j = isJson ? await r.json() : null;
            if (ac.signal.aborted) return;
            console.log([j,r]);

            if (!r.ok) {
                throw new Error(
                    typeof j?.detail === 'string' ? j.detail : `Scan failed (HTTP ${r.status}).`
                );
            }
            if (!j) throw new Error('The server did not return JSON. Check the proxy for this route.');
            setResult(j as OcrResponse);
        } catch (e) {
            if (ac.signal.aborted) return;
            setError(e instanceof Error ? e.message : 'Scan failed.');
        } finally {
            if (abortRef.current === ac) setLoading(false);
        }
    };

    const pick = async (f: File | undefined | null) => {
        if (!f) return;
        const id = ++pickId.current;
        setResult(null);
        setError(null);
        setTab('Text lines');
        setAutoCropped(false);
        setEdited(false);
        setPreparing(false);
        if (!ACCEPT.includes(f.type)) {
            setFile(null); setWorking(null);
            setError('Please choose a JPG, PNG or WebP image.');
            return;
        }
        if (f.size > MAX_MB * 1024 * 1024) {
            setFile(null); setWorking(null);
            setError(`The image is larger than ${MAX_MB} MB.`);
            return;
        }
        setFile(f);
        setWorking(f);

        let target = f;
        if (autoCrop) {
            setPreparing(true);
            try {
                const cropped = await autoCropFile(f);
                if (id !== pickId.current) return; // a newer upload took over
                if (cropped) {
                    target = cropped;
                    setWorking(cropped);
                    setAutoCropped(true);
                }
            } catch {
                /* could not trim: keep the original */
            } finally {
                if (id === pickId.current) setPreparing(false);
            }
        }
        if (autoScan && id === pickId.current) scan(target);
    };

    const onChange = (e: ChangeEvent<HTMLInputElement>) => {
        pick(e.target.files?.[0]);
        e.target.value = '';
    };

    const onDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragging(false);
        pick(e.dataTransfer.files?.[0]);
    };

    const reset = () => {
        pickId.current++;
        setPreparing(false);
        setAutoCropped(false);
        setEdited(false);
        abortRef.current?.abort();
        setLoading(false);
        setFile(null);
        setWorking(null);
        setResult(null);
        setError(null);
        setTab('Text lines');
    };

    const useOriginal = () => {
        if (!file) return;
        setWorking(file);
        setEdited(false);
        setAutoCropped(false);
        scan(file);
    };

    const isCropped = !!file && !!working && working !== file;

    // called by the popup: the edited picture becomes the one that is scanned
    const applyEdit = (f: File) => {
        setWorking(f);
        setEdited(true);
        setAutoCropped(false);
        setResult(null); // the old result belongs to the old picture
        setError(null);
    };
    const busy = loading || preparing;

    // ---- result data ----
    const lines: { text: string }[] = Array.isArray(result?.lines)
        ? (result!.lines as unknown[]).map((l) => ({ text: lineText(l) }))
        : [];
    const fields = result ? extraFields(result) : [];
    const fullText = lines.map((l) => l.text).join('\n');
    const desc = endpoint && 'desc' in endpoint ? String((endpoint as { desc?: string }).desc ?? '') : '';

    return (
        <div className="space-y-4">
            <style>{CSS}</style>

            <div>
                <h2 className="font-head text-2xl font-bold">{title}</h2>
                <p className="text-sm text-muted">
                    Upload a photo of a {subject}, edit or crop it if needed, and the text is extracted automatically.
                </p>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
                {/* LEFT: upload + crop */}
                <section className="min-w-0 space-y-4 rounded-3xl border border-line bg-panel p-4 shadow-sm">
                    <div
                        role="button"
                        tabIndex={0}
                        aria-label={`Upload a ${subject} image`}
                        onClick={() => inputRef.current?.click()}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
                        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={onDrop}
                        className={`group relative grid min-h-72 cursor-pointer place-items-center rounded-2xl border-2 p-6 text-center transition duration-200 motion-reduce:transition-none
                                    focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent
                                    ${dragging
                                        ? 'scale-[1.01] border-dashed border-accent bg-accent-soft'
                                        : preview
                                          ? 'border-line bg-page'
                                          : 'border-dashed border-line hover:border-accent hover:bg-page'}`}>
                        <Brackets tight={dragging} />

                        {preview ? (
                            <div className="relative inline-block max-w-full overflow-hidden rounded-xl shadow-md">
                                <img src={preview} alt={`${subject} preview`}
                                     className="block max-h-96 w-auto max-w-full object-contain" />
                                {loading && <ScanBeam />}

                                {(preparing || loading || result) && (
                                    <span role="status"
                                          className="absolute left-2 top-2 flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-xs font-medium shadow">
                                        <span className={`size-2 rounded-full bg-accent ${preparing || loading ? 'animate-pulse' : ''}`} aria-hidden="true" />
                                        {preparing
                                            ? 'Cropping…'
                                            : loading
                                              ? 'Scanning…'
                                              : `${lines.length} line${lines.length === 1 ? '' : 's'} found`}
                                    </span>
                                )}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center gap-3">
                                <span className="grid size-16 place-items-center rounded-full bg-accent-soft text-accent transition-transform duration-200 group-hover:-translate-y-1 motion-reduce:transition-none">
                                    <svg viewBox="0 0 24 24" className={`size-8 ${dragging ? 'ocr-bob' : ''}`} fill="none" stroke="currentColor"
                                         strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                                    </svg>
                                </span>
                                <div>
                                    <p className="font-head text-base font-semibold">
                                        {dragging ? `Drop the ${subject} here` : `Upload a ${subject} photo`}
                                    </p>
                                    <p className="mt-1 text-sm text-muted">Click to browse or drag and drop</p>
                                </div>
                                <div className="flex gap-1.5 text-xs text-muted">
                                    {['JPG', 'PNG', 'WebP'].map((f) => (
                                        <span key={f} className="rounded-full border border-line px-2.5 py-0.5">{f}</span>
                                    ))}
                                    <span className="rounded-full border border-line px-2.5 py-0.5">up to {MAX_MB} MB</span>
                                </div>
                            </div>
                        )}
                    </div>

                    <input ref={inputRef} type="file" accept={ACCEPT.join(',')} onChange={onChange} className="hidden" />

                    {working && (
                        <div className="flex items-center gap-3 rounded-xl border border-line bg-page px-3 py-2.5">
                            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent" aria-hidden="true">
                                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8}
                                     strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
                                    <circle cx="9" cy="10" r="1.6" />
                                    <path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4" />
                                </svg>
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{working.name}</p>
                                <p className="text-xs text-muted">{(working.size / 1024).toFixed(0)} KB</p>
                            </div>
                            {isCropped && (
                                <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent">
                                    {edited ? 'edited' : 'auto-cropped'}
                                </span>
                            )}
                        </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                        <Button onClick={() => working && scan(working)} disabled={!working || busy}>
                            {loading ? 'Scanning…' : result ? 'Rescan' : 'Scan'}
                        </Button>
                        <Button onClick={() => { setEditTool('card'); setEditOpen(true); }} disabled={!working || busy}>Crop &amp; Straighten</Button>
                        <Button onClick={() => { setEditTool('crop'); setEditOpen(true); }} disabled={!working || busy}>Edit</Button>
                        {isCropped && (
                            <Button onClick={useOriginal} disabled={loading}>Use original</Button>
                        )}
                        <Button onClick={() => inputRef.current?.click()} disabled={loading}>
                            {file ? 'Change image' : 'Choose image'}
                        </Button>
                        {(file || result) && (
                            <Button onClick={reset} disabled={loading}>Clear</Button>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-x-6 gap-y-2">
                        <Switch checked={autoCrop} onChange={setAutoCrop} label="Straighten and crop the card automatically" />
                        <Switch checked={autoScan} onChange={setAutoScan} label="Scan automatically when an image is chosen" />
                    </div>

                    {error && (
                        <p role="alert" className="rounded-xl border border-bad bg-page px-3 py-2 text-sm text-bad">
                            {error}
                        </p>
                    )}
                </section>

                {/* RIGHT: result */}
                <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-panel
                                    xl:sticky xl:top-[4.5rem] xl:max-h-[calc(100dvh-5.5rem)] xl:self-start">
                    <div className="flex items-center justify-between gap-2 px-4 pt-3">
                        <h3 className="font-head text-lg font-semibold">Result</h3>
                        <div className="flex items-center gap-2">
                            {result && (
                                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent">
                                    {lines.length} lines
                                </span>
                            )}
                            {lines.length > 0 && (
                                <Button onClick={() => copy(fullText, 'all')} className="h-8 text-xs">
                                    {copied === 'all' ? 'Copied' : 'Copy all'}
                                </Button>
                            )}
                        </div>
                    </div>

                    <div role="tablist" className="mt-2 flex gap-1 border-b border-line px-2">
                        {TABS.map((t) => (
                            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
                                    className="-mb-px border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:text-ink aria-selected:border-accent aria-selected:text-accent">
                                {t}
                                {t === 'Text lines' && result ? <span className="ml-1.5 text-xs opacity-70">{lines.length}</span> : null}
                                {t === 'Fields' && result ? <span className="ml-1.5 text-xs opacity-70">{fields.length}</span> : null}
                            </button>
                        ))}
                    </div>

                    <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="space-y-2 p-4" aria-busy="true">
                                {[80, 60, 70, 50].map((w, i) => (
                                    <div key={i} className="h-4 animate-pulse rounded bg-page" style={{ width: `${w}%` }} />
                                ))}
                                <p className="pt-1 text-xs text-muted">Reading the {subject}… the first request can take longer.</p>
                            </div>
                        ) : (
                            <>
                                {tab === 'Text lines' && (lines.length ? (
                                    <ol>
                                        {lines.map((l, i) => (
                                            <li key={i} data-active={active === i ? '' : undefined}
                                                onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}
                                                className="group flex items-start gap-3 border-b border-line px-4 py-2.5 transition-colors data-active:bg-accent-soft">
                                                <span className="w-6 shrink-0 pt-0.5 text-right font-code text-xs text-muted">{i + 1}</span>
                                                <span className="min-w-0 flex-1 wrap-break-word font-khmer leading-relaxed">{l.text}</span>
                                                <button type="button" onClick={() => copy(l.text, 'line' + i)}
                                                        className="shrink-0 rounded-md border border-line px-2 py-0.5 text-xs text-muted opacity-0 transition hover:border-accent hover:text-accent focus-visible:opacity-100 group-hover:opacity-100">
                                                    {copied === 'line' + i ? 'Copied' : 'Copy'}
                                                </button>
                                            </li>
                                        ))}
                                    </ol>
                                ) : (
                                    <p className={empty}>
                                        {result
                                            ? 'No text was found. Try cropping closer to the text.'
                                            : 'Choose an image. It is scanned automatically.'}
                                    </p>
                                ))}

                                {tab === 'Fields' && (fields.length ? (
                                    <dl className="divide-y divide-line">
                                        {fields.map(([k, v]) => (
                                            <div key={k} className="grid grid-cols-[120px_minmax(0,1fr)_auto] items-start gap-3 px-4 py-3">
                                                <dt className="truncate pt-0.5 font-code text-xs uppercase tracking-wider text-muted">
                                                    {k.replace(/_/g, ' ')}
                                                </dt>
                                                <dd className="wrap-break-word font-khmer text-sm leading-relaxed">{v}</dd>
                                                <button type="button" onClick={() => copy(v, 'f' + k)}
                                                        className="rounded-md border border-line px-2 py-0.5 text-xs text-muted hover:border-accent hover:text-accent">
                                                    {copied === 'f' + k ? 'Copied' : 'Copy'}
                                                </button>
                                            </div>
                                        ))}
                                    </dl>
                                ) : (
                                    <p className={empty}>
                                        {result ? 'This endpoint returned no extra fields.' : 'No fields yet.'}
                                    </p>
                                ))}

                                {tab === 'Code' && (
                                    <div className="space-y-3 p-4">
                                        {desc && <p className="text-xs text-muted">{desc}</p>}
                                        {endpoint ? (
                                            <pre className="overflow-auto rounded-lg border border-line bg-page p-4 font-code text-[13px] leading-relaxed">
                                                {curlSample(endpoint)}
                                            </pre>
                                        ) : (
                                            <p className="text-sm text-muted">Endpoint "{endpointId}" not found.</p>
                                        )}
                                        {result && (
                                            <pre className="max-h-[40vh] overflow-auto rounded-lg border border-line bg-page p-4 font-code text-[13px] leading-relaxed">
                                                {JSON.stringify(result, null, 2)}
                                            </pre>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </section>
            </div>

            {editOpen && working && (
                <EditDialog source={working} subject={subject} initialTool={editTool} onApply={applyEdit} onClose={() => setEditOpen(false)} />
            )}
        </div>
    );
}