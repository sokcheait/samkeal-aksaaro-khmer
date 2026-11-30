import { useT, type Key } from '../hooks/i18n';
import { useStyle } from '../hooks/util';
import LanguageSelect from '../components/common/LanguageSelect';
import StylePicker from '../components/ui/StylePicker';

interface Props {
    /** A link to the other page (Register on the sign-in page, Sign in on the register page). */
    action?: { href: string; label: Key };
}

/** Logo, an optional link to the other page, and the language select, above the sign-in and register pages. */
export default function AuthLayout({ action }: Props) {
    const t = useT();

    const [style, setStyle] = useStyle();

    return (
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-panel px-4 sm:px-6">
            <a href="/" className="flex min-w-0 items-center gap-2.5" aria-label={t('app.name')}>
                {/* Replace this tile with your logo: <img src="/logo.svg" alt="" className="size-8" /> */}
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent font-khmer text-lg font-bold text-white">ក</span>
                <span className="truncate font-head text-base font-bold">{t('app.name')}</span>
            </a>

            <div className="flex items-center gap-3">
                {action && (
                <a href={action.href}
                    className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium transition-colors hover:border-accent hover:text-accent">
                    {t(action.label)}
                </a>
                )}
                <StylePicker value={style} onChange={setStyle} />
                <LanguageSelect />
            </div>
        </header>
    );
}    