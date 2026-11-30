import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { AuthUser } from '../hooks/useAuth';
import { useStyle } from '../hooks/util';
import { Badge, Button } from '../components/ui/primitives';
import StylePicker from '../components/ui/StylePicker';
import LanguageSelect from '../components/common/LanguageSelect';
import Sidebar from '../layouts/Sidebar';
import { Link } from 'react-router-dom';
import Logo from '../components/common/Logo';

interface Props {
    children: ReactNode;
    user: AuthUser;
    onLogout: () => void;
    path?: string;
}

export default function MainLayout({ children, user, onLogout, path = '' }: Props) {
    const [style, setStyle] = useStyle();
    const box = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const initial = (user.name || user.email || '?').trim().charAt(0).toUpperCase();
    const here = path.replace(/\/+$/, '');

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (!box.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <>
            <header className="sticky top-0 z-30 border-b border-line bg-panel/90 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-375 items-center justify-between gap-3 px-4">
                    <Link to="/dashboard" className="flex min-w-0 items-center gap-2.5">
                        <Logo />
                        <h1
                            className="
                                truncate font-head text-xl font-bold max-sm:text-base
                                tracking-normal leading-relaxed
                                bg-linear-to-r from-blue-600
                                via-indigo-500 to-purple-600
                                bg-clip-text text-transparent
                                transition-all duration-300
                                group-hover:from-indigo-600
                                group-hover:via-purple-600
                                group-hover:to-pink-500
                            "
                        >
                            ការសម្គាល់អក្សរដោយស្វ័យប្រវត្តិ
                        </h1>
                    </Link>
                    {/* <h1 className="truncate font-head text-xl font-bold max-sm:text-base">ការសម្គាល់អក្សរដោយស្វ័យប្រវត្តិ</h1> */}
                    <div className="flex shrink-0 items-center gap-2">
                        <StylePicker value={style} onChange={setStyle} />
                        <LanguageSelect />

                        <div ref={box} className="relative">
                            <Button aria-expanded={open} aria-haspopup="menu"
                                    onClick={() => setOpen((o) => !o)} className="h-9 gap-2">
                                <span className="grid size-6 place-items-center rounded-full bg-accent text-xs font-semibold text-white">{initial}</span>
                                <span className="max-w-35 truncate max-sm:hidden">{user.name}</span>
                            </Button>

                            {open && (
                                <div role="menu"
                                     className="absolute right-0 z-20 mt-2 w-65 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-panel p-2 shadow-lg">
                                    <div className="space-y-1 px-3 py-2.5">
                                        <p className="truncate font-medium">{user.name}</p>
                                        {user.email && <p className="truncate text-xs text-muted">{user.email}</p>}
                                        <Badge>{user.role}</Badge>
                                    </div>
                                    <div className="my-1 border-t border-line" />
                                    <button type="button" role="menuitem"
                                            onClick={() => { setOpen(false); onLogout(); }}
                                            className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-medium text-bad hover:bg-page">
                                        Sign out
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            <div className="mx-auto flex max-w-375 flex-col gap-4 p-4 lg:flex-row">
                <Sidebar />

                <main className="min-w-0 flex-1">{children}</main>
            </div>

            <footer className="pb-6 text-center font-code text-xs text-muted">
                The first request after idle time can take longer while the models load.
            </footer>
        </>
    );
}