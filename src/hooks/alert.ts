// src/lib/alert.ts
// Toasts and a confirm dialog with no package and no React provider, so you can call them from
// anywhere (components, hooks, plain functions):
//
//   import { toast, confirmDialog } from '../../lib/alert';
//   toast.success('Saved');
//   if (await confirmDialog({ title: 'Delete?', text: 'This cannot be undone.', danger: true })) { ... }
//
// Built with the browser's native <dialog> and the same theme tokens as the rest of the app
// (panel, line, accent, bad, muted). Text is always inserted as text, never as HTML.

type Kind = 'success' | 'error' | 'info';

export type ConfirmOptions = {
    title: string;
    text?: string;
    confirmText?: string;
    cancelText?: string;
    /** Red confirm button, warning icon, and the Cancel button focused first. */
    danger?: boolean;
};

const DURATION = 4000; // ms before a toast closes by itself
const MAX_VISIBLE = 4;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text?: string): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

// ------------------------------------------------------------------ toast
const DOT: Record<Kind, string> = { success: 'bg-accent', error: 'bg-bad', info: 'bg-muted' };

let stack: HTMLDivElement | null = null;

function getStack(): HTMLDivElement {
    if (stack && stack.isConnected) return stack;
    const outer = el('div', 'pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center p-4 sm:items-end');
    stack = el('div', 'flex w-full max-w-sm flex-col gap-2');
    stack.setAttribute('aria-live', 'polite');
    outer.appendChild(stack);
    document.body.appendChild(outer);
    return stack;
}

function showToast(kind: Kind, message: string): void {
    const list = getStack();
    while (list.children.length >= MAX_VISIBLE) list.firstElementChild?.remove();

    const item = el(
        'div',
        'pointer-events-auto flex translate-y-2 items-start gap-3 rounded-xl border border-line bg-panel px-4 py-3 text-sm opacity-0 shadow-lg transition duration-200 motion-reduce:transition-none',
    );
    item.setAttribute('role', kind === 'error' ? 'alert' : 'status');

    const close = el(
        'button',
        '-mr-1 rounded-md px-1.5 text-muted hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent',
        '×',
    );
    close.type = 'button';
    close.setAttribute('aria-label', 'Dismiss');

    item.append(el('span', `mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[kind]}`), el('p', 'min-w-0 flex-1 break-words', message), close);

    let timer = 0;
    const stop = () => window.clearTimeout(timer);
    const start = () => {
        stop();
        timer = window.setTimeout(remove, DURATION);
    };
    const remove = () => {
        stop();
        item.remove();
    };

    close.addEventListener('click', remove);
    item.addEventListener('mouseenter', stop); // hovering or focusing pauses the timer
    item.addEventListener('mouseleave', start);
    item.addEventListener('focusin', stop);
    item.addEventListener('focusout', start);

    list.appendChild(item);
    requestAnimationFrame(() => item.classList.remove('translate-y-2', 'opacity-0'));
    start();
}

export const toast = {
    success: (message: string) => showToast('success', message),
    error: (message: string) => showToast('error', message),
    info: (message: string) => showToast('info', message),
};

// ---------------------------------------------------------------- confirm
const BUTTON =
    'inline-flex h-9 items-center rounded-lg px-4 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';

const WARNING_ICON =
    '<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 8v5M12 16.5v.01"/><path d="M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>';

let dialogCount = 0;

/** Ask a yes/no question. Resolves to true only when the person confirms. */
export function confirmDialog({
    title,
    text,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    danger = false,
}: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => {
        const id = ++dialogCount;
        const dialog = el(
            'dialog',
            'm-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-line bg-panel p-0 text-inherit shadow-xl backdrop:bg-black/40',
        );
        dialog.setAttribute('aria-labelledby', `confirm-title-${id}`);

        const body = el('div', 'p-6');
        const row = el('div', 'flex flex-col items-center gap-4 text-center');

        if (danger) {
            const icon = el('span', 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-bad text-bad');
            icon.setAttribute('aria-hidden', 'true');
            icon.innerHTML = WARNING_ICON; // fixed markup, no user text
            row.appendChild(icon);
        }

        const copy = el('div', 'min-w-0');
        const heading = el('h2', 'font-head text-lg font-semibold', title);
        heading.id = `confirm-title-${id}`;
        copy.appendChild(heading);
        if (text) {
            const p = el('p', 'mt-2 text-sm text-muted', text);
            p.id = `confirm-text-${id}`;
            dialog.setAttribute('aria-describedby', p.id);
            copy.appendChild(p);
        }
        row.appendChild(copy);

        const cancel = el('button', `${BUTTON} border border-line hover:border-accent hover:text-accent focus-visible:outline-accent`, cancelText);
        const ok = el('button', `${BUTTON} text-white ${danger ? 'bg-bad focus-visible:outline-bad' : 'bg-accent focus-visible:outline-accent'}`, confirmText);
        cancel.type = ok.type = 'button';

        const actions = el('div', 'mt-6 flex justify-center gap-2');
        actions.append(cancel, ok);
        body.append(row, actions);
        dialog.appendChild(body);

        // Esc, Cancel and a click on the backdrop all answer "no"
        let answer = false;
        const finish = (value: boolean) => {
            answer = value;
            dialog.close();
        };
        ok.addEventListener('click', () => finish(true));
        cancel.addEventListener('click', () => finish(false));
        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) finish(false);
        });
        dialog.addEventListener('close', () => {
            dialog.remove();
            resolve(answer);
        });

        document.body.appendChild(dialog);
        dialog.showModal();
        (danger ? cancel : ok).focus();
    });
}