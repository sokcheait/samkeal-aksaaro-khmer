import { useEffect, useRef, useState } from 'react';
import { useLang, useT, type Lang } from '../../hooks/i18n';

const languages: { id: Lang; label: string; flag: string }[] = [
    { id: 'km', label: 'ខ្មែរ', flag: 'kh' },
    { id: 'en', label: 'English', flag: 'us' },
];

/** Language dropdown with flags. Used in the sign-in header and in the top bar. */
export default function LanguageSelect() {
    const t = useT();
    const [lang, setLang] = useLang();
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const selectedLanguage = languages.find((language) => language.id === lang) ?? languages[0];

    // close on an outside click or Escape
    useEffect(() => {
        if (!open) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setOpen(false);
        };
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    const changeLanguage = (value: Lang) => {
        setLang(value);
        setOpen(false);
    };

    return (
        <div ref={dropdownRef} className="relative shrink-0">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-label={t('header.lang')}
                aria-expanded={open}
                aria-haspopup="listbox"
                className="flex items-center gap-2 rounded-lg border border-line bg-page px-3 py-2 text-sm font-medium text-ink transition-colors hover:border-accent hover:bg-panel focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
                <span className={`fi fi-${selectedLanguage.flag} rounded-sm`} aria-hidden="true" />
                <span>{selectedLanguage.label}</span>
                <svg
                    className={`size-3.5 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
                    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                >
                    <path d="m7 10 5 5 5-5" />
                </svg>
            </button>

            {open && (
                <div
                    role="listbox"
                    aria-label={t('header.lang')}
                    className="absolute right-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-xl border border-line bg-panel p-1.5 shadow-lg"
                >
                    {languages.map((language) => {
                        const active = lang === language.id;
                        return (
                            <button
                                key={language.id}
                                type="button"
                                role="option"
                                aria-selected={active}
                                onClick={() => changeLanguage(language.id)}
                                className={`flex w-full items-center gap-3 rounded-lg px-3 mb-2 py-2.5 text-sm transition-colors ${
                                    active ? 'bg-accent/10 font-semibold text-accent' : 'text-ink hover:bg-page'
                                }`}
                            >
                                <span className={`fi fi-${language.flag} rounded-sm`} aria-hidden="true" />
                                <span className="flex-1 text-left">{language.label}</span>
                                {active && (
                                    <svg
                                        className="size-4 text-accent" viewBox="0 0 24 24" fill="none"
                                        stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                                        strokeLinejoin="round" aria-hidden="true"
                                    >
                                        <path d="m5 12 4 4L19 6" />
                                    </svg>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}