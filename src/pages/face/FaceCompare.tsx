import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, ReactNode } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useCopy } from '../../hooks/util';
import { Button } from '../../components/ui/primitives';

const MAX_MB = 10;
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];
const PATH = '/api/face-compare';

// empty in development (the Vite proxy handles /api); set VITE_API_URL for the deployed site
const API_URL = ((import.meta as unknown as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL ?? '').replace(/\/$/, '');

/** The "data" part of the /api/face-compare response. */
interface FaceCompareData {
    match: boolean;
    score: number;        // cosine similarity, higher = more alike
    threshold: number;    // scores at or above this count as a match
    id_faces: number;
    selfie_faces: number;
    needs_review: boolean;
}

type Slot = 'id' | 'selfie';

const TABS = ['Result', 'Code'] as const;
type Tab = (typeof TABS)[number];

const empty = 'grid min-h-40 place-items-center px-4 text-center text-sm text-muted';

function checkFile(f: File): string | null {
    if (!ACCEPT.includes(f.type)) return 'Please choose a JPG, PNG or WebP image.';
    if (f.size > MAX_MB * 1024 * 1024) return `The image is larger than ${MAX_MB} MB.`;
    return null;
}

/** Turn an error response from the API into one readable sentence. */
function errorMessage(j: unknown, status: number): string {
    const detail = (j as { detail?: unknown } | null)?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail.length) {
        const first = detail[0] as { loc?: unknown[]; msg?: string };
        const where = Array.isArray(first.loc) ? first.loc.filter((p) => p !== 'body').join(' ') : '';
        return `${where ? where + ': ' : ''}${first.msg ?? 'Invalid request.'}`;
    }
    if (status === 401) return 'Your session has expired. Please sign in again.';
    if (status === 413) return `Each image must be ${MAX_MB} MB or smaller.`;
    return `Compare failed (HTTP ${status}).`;
}

/** A preview URL for a file that is released when the file changes or the page closes. */
function useObjectUrl(file: File | null): string | null {
    const [url, setUrl] = useState<string | null>(null);
    useEffect(() => {
        if (!file) { setUrl(null); return; }
        const u = URL.createObjectURL(file);
        setUrl(u);
        return () => URL.revokeObjectURL(u);
    }, [file]);
    return url;
}

function Icon({ children, className = 'size-8' }: { children: ReactNode; className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8}
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
    );
}

/** One upload box: drop a file, click to browse, or (selfie) open the camera. */
function PhotoSlot({ label, hint, file, invalid, error, disabled, camera, onCamera, onPick, onClear, children }: {
    label: string;
    hint: string;
    file: File | null;
    invalid: boolean;
    error: string | null;
    disabled: boolean;
    camera?: boolean;
    onCamera?: () => void; // opens the live camera; without it (or on http) the phone's camera app is used
    onPick: (f: File) => void;
    onClear: () => void;
    children: ReactNode; // the icon shown while empty
}) {
    const inputRef = useRef<HTMLInputElement>(null);
    const cameraRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const url = useObjectUrl(file);

    const onChange = (e: ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (f) onPick(f);
    };
    const openCamera = () => {
        // getUserMedia only works on https or localhost; elsewhere fall back to the phone's own camera app
        if (onCamera && window.isSecureContext && typeof navigator.mediaDevices?.getUserMedia === 'function') onCamera();
        else cameraRef.current?.click();
    };
    const onDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer.files?.[0];
        if (f && !disabled) onPick(f);
    };

    return (
        <div className="min-w-0 space-y-2">
            <p className="font-head text-sm font-semibold">{label}</p>

            <div
                role="button"
                tabIndex={0}
                aria-label={`Upload ${label.toLowerCase()}`}
                onClick={() => !disabled && inputRef.current?.click()}
                onKeyDown={(e) => { if (!disabled && (e.key === 'Enter' || e.key === ' ')) inputRef.current?.click(); }}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`grid min-h-52 cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 p-3 text-center transition-colors motion-reduce:transition-none
                            focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent
                            ${invalid
                                ? 'border-bad bg-page'
                                : dragging
                                  ? 'border-dashed border-accent bg-accent-soft'
                                  : url
                                    ? 'border-line bg-page'
                                    : 'border-dashed border-line hover:border-accent hover:bg-page'}`}>
                {url ? (
                    <img src={url} alt={`${label} preview`} className="max-h-52 w-auto max-w-full rounded-lg object-contain shadow" />
                ) : (
                    <div className="flex flex-col items-center gap-2 text-muted">
                        <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent">{children}</span>
                        <p className="text-sm">{dragging ? 'Drop it here' : 'Click or drag a photo'}</p>
                        <p className="text-xs">{hint}</p>
                    </div>
                )}
            </div>

            <input ref={inputRef} type="file" accept={ACCEPT.join(',')} onChange={onChange} className="hidden" />
            {camera && (
                <input ref={cameraRef} type="file" accept="image/*" capture="user" onChange={onChange} className="hidden" />
            )}

            {file && (
                <p className="truncate text-xs text-muted">
                    {file.name} · {(file.size / 1024).toFixed(0)} KB
                </p>
            )}

            <div className="flex flex-wrap gap-2">
                <Button onClick={() => inputRef.current?.click()} disabled={disabled}>{file ? 'Change' : 'Choose'}</Button>
                {camera && <Button onClick={openCamera} disabled={disabled}>Use camera</Button>}
                {file && <Button onClick={onClear} disabled={disabled}>Remove</Button>}
            </div>

            {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        </div>
    );
}

/** A bar from 0 to 1 with a tick at the match threshold. */
function ScoreMeter({ score, threshold, match }: { score: number; threshold: number; match: boolean }) {
    const unit = (v: number) => Math.min(1, Math.max(0, v)) * 100;
    return (
        <div className="space-y-1.5">
            <div className="relative h-3 rounded-full border border-line bg-page"
                 role="meter" aria-valuemin={0} aria-valuemax={1} aria-valuenow={Math.min(1, Math.max(0, score))}
                 aria-label="Similarity score">
                <div className={`h-full rounded-full ${match ? 'bg-emerald-500' : 'bg-bad'}`} style={{ width: `${unit(score)}%` }} />
                <span aria-hidden="true" className="absolute -top-1 h-5 w-0.5 rounded bg-ink" style={{ left: `${unit(threshold)}%` }} />
            </div>
            <div className="relative h-4 text-[11px] text-muted" aria-hidden="true">
                <span className="absolute left-0">0</span>
                <span className="absolute -translate-x-1/2" style={{ left: `${unit(threshold)}%` }}>match from {threshold.toFixed(2)}</span>
                <span className="absolute right-0">1</span>
            </div>
        </div>
    );
}

function cameraError(e: unknown): string {
    const name = e instanceof DOMException ? e.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError') {
        return 'Camera access was blocked. Allow the camera for this site in the browser settings, then try again.';
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this device.';
    if (name === 'NotReadableError') return 'The camera is being used by another app. Close it and try again.';
    return 'Could not start the camera.';
}

/** Live camera in a popup. "Take photo" saves the current frame as a JPEG file. */
function CameraDialog({ onCapture, onClose }: { onCapture: (f: File) => void; onClose: () => void }) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const [status, setStatus] = useState<'starting' | 'ready' | 'error'>('starting');
    const [message, setMessage] = useState<string | null>(null);

    useEffect(() => {
        const el = dialogRef.current;
        if (el && !el.open) el.showModal();
    }, []);

    // start the camera, and always switch it off again (closing the popup, leaving the page)
    useEffect(() => {
        let stream: MediaStream | null = null;
        let cancelled = false;
        (async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
                    audio: false,
                });
                if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
                const v = videoRef.current;
                if (!v) return;
                v.srcObject = stream;
                await v.play();
                if (!cancelled) setStatus('ready');
            } catch (e) {
                if (cancelled) return;
                setStatus('error');
                setMessage(cameraError(e));
            }
        })();
        return () => {
            cancelled = true;
            stream?.getTracks().forEach((t) => t.stop());
        };
    }, []);

    const close = () => dialogRef.current?.close(); // fires onClose, also for Esc

    const take = () => {
        const v = videoRef.current;
        if (!v || !v.videoWidth) return;
        const canvas = document.createElement('canvas');
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(v, 0, 0); // the saved photo is not mirrored, only the preview is
        canvas.toBlob((blob) => {
            if (!blob) { setStatus('error'); setMessage('Could not take the photo.'); return; }
            onCapture(new File([blob], `selfie-${Date.now()}.jpg`, { type: 'image/jpeg' }));
            close();
        }, 'image/jpeg', 0.92);
    };

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="camera-title"
            onClose={onClose}
            onClick={(e) => { if (e.target === e.currentTarget) close(); }}
            className="m-auto w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-3xl border border-line bg-panel p-0 text-inherit shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <h2 id="camera-title" className="font-head text-lg font-semibold">Take a selfie</h2>
                <button type="button" onClick={close} aria-label="Close camera" title="Close camera"
                        className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-page hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                    <Icon className="size-5"><path d="M6 6l12 12M18 6 6 18" /></Icon>
                </button>
            </div>

            <div className="space-y-3 p-4">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-black">
                    {/* playsInline + muted: needed for the video to start on iPhones */}
                    <video ref={videoRef} playsInline muted autoPlay aria-label="Camera preview"
                           className="size-full object-cover" style={{ transform: 'scaleX(-1)' }} />
                    {status === 'ready' && (
                        <div aria-hidden="true"
                             className="pointer-events-none absolute left-1/2 top-1/2 h-4/5 w-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-white/70" />
                    )}
                    {status !== 'ready' && (
                        <div role={status === 'error' ? 'alert' : 'status'}
                             className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white">
                            {status === 'starting' ? 'Starting the camera…' : message}
                        </div>
                    )}
                </div>

                <p className="text-xs text-muted">Face the camera in good light and keep your face inside the oval.</p>

                <div className="flex justify-end gap-2">
                    <Button onClick={close}>Cancel</Button>
                    <button type="button" onClick={take} disabled={status !== 'ready'}
                            className="inline-flex h-10 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                        Take photo
                    </button>
                </div>
            </div>
        </dialog>
    );
}

export default function FaceCompare({ title = 'Face compare' }: { title?: string }) {
    const { token } = useAuth();
    const { copied, copy } = useCopy();
    const abortRef = useRef<AbortController | null>(null);

    const [idFile, setIdFile] = useState<File | null>(null);
    const [selfie, setSelfie] = useState<File | null>(null);
    const [fileError, setFileError] = useState<{ slot: Slot; message: string } | null>(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [data, setData] = useState<FaceCompareData | null>(null);
    const [raw, setRaw] = useState<unknown>(null); // the full response: { code, status, data }
    const [tab, setTab] = useState<Tab>('Result');
    const [cameraOpen, setCameraOpen] = useState(false);

    // cancel a running request when leaving the page
    useEffect(() => () => abortRef.current?.abort(), []);

    const compare = async (a: File, b: File) => {
        abortRef.current?.abort(); // a newer request replaces the older one
        const ac = new AbortController();
        abortRef.current = ac;

        setLoading(true);
        setError(null);
        setData(null);
        setTab('Result');
        try {
            const body = new FormData();
            body.append('id_image', a);
            body.append('selfie', b);

            let r: Response;
            try {
                r = await fetch(`${API_URL}${PATH}`, {
                    method: 'POST',
                    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
                    body, // the browser sets the multipart header itself
                    signal: ac.signal,
                });
            } catch {
                if (ac.signal.aborted) return;
                throw new Error('Cannot connect to the server. Please try again.');
            }

            const isJson = (r.headers.get('content-type') ?? '').includes('application/json');
            const j = isJson ? await r.json() : null;
            if (ac.signal.aborted) return;

            if (!r.ok) throw new Error(errorMessage(j, r.status));
            if (!j) throw new Error('The server did not return JSON. Check the proxy for this route.');
            const d = (j.data ?? j) as FaceCompareData;
            if (typeof d.score !== 'number') throw new Error('The server returned an unexpected response.');
            setRaw(j);
            setData(d);
        } catch (e) {
            if (ac.signal.aborted) return;
            setError(e instanceof Error ? e.message : 'Compare failed.');
        } finally {
            if (abortRef.current === ac) setLoading(false);
        }
    };

    const stop = () => {
        abortRef.current?.abort();
        setLoading(false);
        setData(null);
        setError(null);
    };

    const pick = (slot: Slot, f: File) => {
        const problem = checkFile(f);
        if (problem) {
            setFileError({ slot, message: problem });
            return;
        }
        setFileError(null);
        stop();
        if (slot === 'id') {
            setIdFile(f);
            if (selfie) compare(f, selfie);
        } else {
            setSelfie(f);
            if (idFile) compare(idFile, f);
        }
    };

    const clear = (slot: Slot) => {
        stop();
        setFileError(null);
        if (slot === 'id') setIdFile(null); else setSelfie(null);
    };

    const clearAll = () => {
        stop();
        setFileError(null);
        setIdFile(null);
        setSelfie(null);
    };

    // which box the server complained about ("No face found in the ID card image" / "... selfie")
    const faultSlot: Slot | null = error?.includes('ID card') ? 'id' : error?.includes('selfie') ? 'selfie' : null;
    const ready = !!idFile && !!selfie;

    const curl = `curl -X POST "${API_URL || 'http://localhost:8001'}${PATH}" \\
  -H "Authorization: Bearer <token>" \\
  -F "id_image=@card.jpg" \\
  -F "selfie=@selfie.jpg"`;

    return (
        <div className="space-y-4">
            <div>
                <h2 className="font-head text-2xl font-bold">{title}</h2>
                <p className="text-sm text-muted">
                    Add the photo of the ID card and a selfie. The two faces are compared as soon as both are chosen.
                </p>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
                {/* LEFT: the two photos */}
                <section className="min-w-0 space-y-4 rounded-3xl border border-line bg-panel p-4 shadow-sm">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <PhotoSlot label="ID card photo" hint="JPG, PNG or WebP" file={idFile}
                                   invalid={faultSlot === 'id' || fileError?.slot === 'id'}
                                   error={fileError?.slot === 'id' ? fileError.message : null}
                                   disabled={false} onPick={(f) => pick('id', f)} onClear={() => clear('id')}>
                            <Icon>
                                <rect x="2" y="5" width="20" height="14" rx="2" />
                                <circle cx="8" cy="11" r="2" />
                                <path d="M13 10h5M13 14h5M5 16c.6-1.6 4.4-1.6 5 0" />
                            </Icon>
                        </PhotoSlot>

                        <PhotoSlot label="Selfie" hint="Face the camera, good light" file={selfie} camera onCamera={() => setCameraOpen(true)}
                                   invalid={faultSlot === 'selfie' || fileError?.slot === 'selfie'}
                                   error={fileError?.slot === 'selfie' ? fileError.message : null}
                                   disabled={false} onPick={(f) => pick('selfie', f)} onClear={() => clear('selfie')}>
                            <Icon>
                                <circle cx="12" cy="9" r="4" />
                                <path d="M4 21c1-4.5 4.2-6.5 8-6.5s7 2 8 6.5" />
                            </Icon>
                        </PhotoSlot>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button onClick={() => idFile && selfie && compare(idFile, selfie)} disabled={!ready || loading}>
                            {loading ? 'Comparing…' : data ? 'Compare again' : 'Compare'}
                        </Button>
                        {(idFile || selfie) && <Button onClick={clearAll} disabled={loading}>Clear all</Button>}
                    </div>

                    {error && (
                        <p role="alert" className="rounded-xl border border-bad bg-page px-3 py-2 text-sm text-bad">{error}</p>
                    )}

                    <p className="text-xs text-muted">
                        The photos are only compared and are not saved. This checks that the faces look alike. It does not
                        check that the selfie is of a live person.
                    </p>
                </section>

                {/* RIGHT: result */}
                <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-panel
                                    xl:sticky xl:top-[4.5rem] xl:max-h-[calc(100dvh-5.5rem)] xl:self-start">
                    <div className="px-4 pt-3">
                        <h3 className="font-head text-lg font-semibold">Result</h3>
                    </div>

                    <div role="tablist" className="mt-2 flex gap-1 border-b border-line px-2">
                        {TABS.map((t) => (
                            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
                                    className="-mb-px border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:text-ink aria-selected:border-accent aria-selected:text-accent">
                                {t}
                            </button>
                        ))}
                    </div>

                    <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="space-y-2 p-4" aria-busy="true">
                                {[70, 90, 50].map((w, i) => (
                                    <div key={i} className="h-4 animate-pulse rounded bg-page" style={{ width: `${w}%` }} />
                                ))}
                                <p className="pt-1 text-xs text-muted">Comparing the faces…</p>
                            </div>
                        ) : tab === 'Result' ? (
                            data ? (
                                <div className="space-y-4 p-4">
                                    <div role="status"
                                         className={`space-y-3 rounded-2xl border-2 p-4 ${data.match ? 'border-emerald-500' : 'border-bad'}`}>
                                        <div>
                                            <p className={`font-head text-xl font-bold ${data.match ? 'text-emerald-600' : 'text-bad'}`}>
                                                {data.match ? 'Faces match' : 'Faces do not match'}
                                            </p>
                                            <p className="font-code text-xs text-muted">
                                                score {data.score.toFixed(3)} · threshold {data.threshold.toFixed(3)}
                                            </p>
                                        </div>
                                        <ScoreMeter score={data.score} threshold={data.threshold} match={data.match} />
                                    </div>

                                    {data.needs_review && (
                                        <p className="rounded-xl border border-amber-500 bg-page px-3 py-2 text-sm text-amber-600">
                                            {data.selfie_faces > 1
                                                ? 'The selfie has more than one face. The largest one was compared.'
                                                : 'The score is close to the threshold. Please check both photos by eye.'}
                                        </p>
                                    )}

                                    <dl className="divide-y divide-line rounded-xl border border-line">
                                        {([
                                            ['Faces on ID card', data.id_faces],
                                            ['Faces in selfie', data.selfie_faces],
                                        ] as const).map(([k, v]) => (
                                            <div key={k} className="flex items-center justify-between px-3 py-2 text-sm">
                                                <dt className="text-muted">{k}</dt>
                                                <dd className="font-code">{v}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                    {data.id_faces > 1 && (
                                        <p className="text-xs text-muted">More than one face was found on the ID card. The largest one was used.</p>
                                    )}
                                </div>
                            ) : (
                                <p className={empty}>
                                    {idFile || selfie ? 'Add both photos to compare.' : 'Choose the ID card photo and a selfie.'}
                                </p>
                            )
                        ) : (
                            <div className="space-y-3 p-4">
                                <div className="relative">
                                    <pre className="overflow-auto rounded-lg border border-line bg-page p-4 font-code text-[13px] leading-relaxed">{curl}</pre>
                                    <Button onClick={() => copy(curl, 'curl')} className="absolute right-2 top-2 h-7 text-xs">
                                        {copied === 'curl' ? 'Copied' : 'Copy'}
                                    </Button>
                                </div>
                                {data && (
                                    <pre className="max-h-[40vh] overflow-auto rounded-lg border border-line bg-page p-4 font-code text-[13px] leading-relaxed">
                                        {JSON.stringify(raw, null, 2)}
                                    </pre>
                                )}
                            </div>
                        )}
                    </div>
                </section>
            </div>

            {cameraOpen && (
                <CameraDialog onCapture={(f) => pick('selfie', f)} onClose={() => setCameraOpen(false)} />
            )}
        </div>
    );
}