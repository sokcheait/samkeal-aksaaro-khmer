import { Link } from 'react-router-dom';

import { Home, ArrowLeft, SearchX } from 'lucide-react';

export default function NotFound() {
    return (
        <div className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-12">
            <div className="w-full max-w-lg text-center">

                {/* Icon */}
                <div className="mx-auto mb-6 grid size-20 place-items-center rounded-3xl bg-accent-soft text-accent">
                    <SearchX size={38} strokeWidth={1.5} />
                </div>

                {/* Error Code */}
                <h1 className="text-8xl font-extrabold tracking-tight text-accent">
                    404
                </h1>

                {/* Message */}
                <h2 className="mt-4 text-2xl font-bold text-ink">
                    Page not found
                </h2>

                <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
                    Sorry, the page you are looking for doesn't exist,
                    has been moved, or is temporarily unavailable.
                </p>

                {/* Actions */}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                    <button
                        type="button"
                        onClick={() => window.history.back()}
                        className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent"
                    >
                        <ArrowLeft size={17} />
                        Go Back
                    </button>

                    <a
                        href="/dashboard"
                        className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                    >
                        <Home size={17} />
                        Back to Dashboard
                    </a>
                </div>

                {/* Footer */}
                <p className="mt-12 text-xs text-muted">
                    Error Code: 404 · Khmer OCR
                </p>
            </div>
        </div>
    );
}