import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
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
    const cropImg = useRef<HTMLImageElement | null>(null);

    const [file, setFile] = useState<File | null>(null);       // the original upload
    const [working, setWorking] = useState<File | null>(null); // what is scanned (original or cropped)
    const [preview, setPreview] = useState<string | null>(null);
    const [dragging, setDragging] = useState(false);
    const [autoScan, setAutoScan] = useState(true);

    const [cropping, setCropping] = useState(false);
    const [done, setDone] = useState<CropRect | null>(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<OcrResponse | null>(null);
    const [tab, setTab] = useState<Tab>('Text lines');
    const [active, setActive] = useState<number | null>(null);

    // must be stable: ImageCropper calls it from an effect
    const onCrop = useCallback((r: CropRect, img: HTMLImageElement) => {
        setDone(r);
        cropImg.current = img;
    }, []);

    // while cropping show the original, otherwise show what is being scanned
    const shown = cropping ? file : working;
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

    const pick = (f: File | undefined | null) => {
        if (!f) return;
        setResult(null);
        setError(null);
        setTab('Text lines');
        setCropping(false);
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
        if (autoScan) scan(f);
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
        abortRef.current?.abort();
        setLoading(false);
        setFile(null);
        setWorking(null);
        setCropping(false);
        setDone(null);
        setResult(null);
        setError(null);
        setTab('Text lines');
    };

    // ---- crop ----
    const startCrop = () => {
        setDone(null);
        setCropping(true);
    };

    const applyCrop = async () => {
        const img = cropImg.current;
        if (!img || !done || !file) return;
        try {
            const cropped = await cropToFile(img, done, file);
            setWorking(cropped);
            setCropping(false);
            setError(null);
            scan(cropped); // auto scan the cropped image
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not crop the image.');
        }
    };

    const useOriginal = () => {
        if (!file) return;
        setWorking(file);
        scan(file);
    };

    const isCropped = !!file && !!working && working !== file;

    // ---- result data ----
    const lines: { text: string }[] = Array.isArray(result?.lines)
        ? (result!.lines as unknown[]).map((l) => ({ text: lineText(l) }))
        : [];
    const fields = result ? extraFields(result) : [];
    const fullText = lines.map((l) => l.text).join('\n');
    const desc = endpoint && 'desc' in endpoint ? String((endpoint as { desc?: string }).desc ?? '') : '';

    return (
        <div className="space-y-4">
            <div>
                <h2 className="font-head text-2xl font-bold">{title}</h2>
                <p className="text-sm text-muted">
                    Upload a photo of a {subject}, crop it if needed, and the text is extracted automatically.
                </p>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
                {/* LEFT: upload + crop */}
                <section className="min-w-0 space-y-3 rounded-2xl border border-line bg-panel p-4">
                    {cropping && preview ? (
                        <div className="grid min-h-64 place-items-center rounded-xl bg-page p-2">
                            <ImageCropper src={preview} alt={`${subject} to crop`} onChange={onCrop} />
                        </div>
                    ) : (
                        <div
                            role="button"
                            tabIndex={0}
                            aria-label={`Upload a ${subject} image`}
                            onClick={() => inputRef.current?.click()}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
                            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                            onDragLeave={() => setDragging(false)}
                            onDrop={onDrop}
                            className={`grid min-h-64 cursor-pointer place-items-center rounded-xl border-2 border-dashed p-4 text-center transition-colors
                                        ${dragging ? 'border-accent bg-accent-soft' : 'border-line hover:bg-page'}`}>
                            {preview ? (
                                <img src={preview} alt={`${subject} preview`}
                                     className="max-h-96 w-auto max-w-full rounded-lg object-contain" />
                            ) : (
                                <div className="space-y-2 text-muted">
                                    <svg viewBox="0 0 24 24" className="mx-auto size-10" fill="none" stroke="currentColor"
                                         strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                                    </svg>
                                    <p className="text-sm font-medium">Click to upload or drag and drop</p>
                                    <p className="text-xs">JPG, PNG or WebP, up to {MAX_MB} MB</p>
                                </div>
                            )}
                        </div>
                    )}

                    <input ref={inputRef} type="file" accept={ACCEPT.join(',')} onChange={onChange} className="hidden" />

                    {working && (
                        <p className="flex items-center gap-2 truncate text-xs text-muted">
                            <span className="truncate">{working.name} · {(working.size / 1024).toFixed(0)} KB</span>
                            {isCropped && (
                                <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 font-medium text-accent">
                                    cropped
                                </span>
                            )}
                        </p>
                    )}

                    {cropping ? (
                        <div className="flex flex-wrap gap-2">
                            <Button onClick={applyCrop} disabled={!done}>Apply &amp; scan</Button>
                            <Button onClick={() => setCropping(false)}>Cancel</Button>
                        </div>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            <Button onClick={() => working && scan(working)} disabled={!working || loading}>
                                {loading ? 'Scanning…' : result ? 'Rescan' : 'Scan'}
                            </Button>
                            <Button onClick={startCrop} disabled={!file || loading}>Crop</Button>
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
                    )}

                    <label className="flex w-fit cursor-pointer items-center gap-2 text-xs text-muted">
                        <input type="checkbox" checked={autoScan} onChange={(e) => setAutoScan(e.target.checked)}
                               className="size-3.5" />
                        Scan automatically when an image is chosen
                    </label>

                    {error && (
                        <p role="alert" className="rounded-lg border border-bad bg-page px-3 py-2 text-sm text-bad">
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
        </div>
    );
}