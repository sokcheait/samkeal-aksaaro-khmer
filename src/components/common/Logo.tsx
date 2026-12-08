import { Cpu } from 'lucide-react';
import { useStyle, getLogoTheme } from '../../hooks/util';
import { useT } from '../../hooks/i18n';

interface LogoProps {
    href?: string;
    showName?: boolean;
    className?: string;
    iconSize?: number;
}

export default function Logo({
    href = '/',
    showName = true,
    className = '',
    iconSize = 22,
}: LogoProps) {
    const t = useT();
    const [style] = useStyle();

    const theme = getLogoTheme(style);

    return (
        <a
            href={href}
            className={`group inline-flex items-center gap-3 ${className}`}
        >
            <span
                className={`
                    relative flex h-11 w-11 shrink-0
                    items-center justify-center
                    overflow-hidden rounded-xl
                    bg-gradient-to-br ${theme.logo}
                    shadow-lg ${theme.glow}
                    transition-all duration-500
                    group-hover:scale-105
                `}
            >
                <span
                    className={`
                        absolute inset-0 rounded-xl
                        ${theme.ping}
                        transition-colors duration-500
                    `}
                />

                <Cpu
                    size={iconSize}
                    className="
                        relative z-10 text-white
                        transition-transform duration-300
                        group-hover:scale-110
                    "
                />

                <span
                    className="
                        absolute -right-1 -top-1
                        h-3 w-3 animate-ping
                        rounded-full bg-white/40
                    "
                />
            </span>

            {showName && (
                <span
                    className={`
                        bg-gradient-to-r ${theme.title}
                        bg-clip-text text-transparent
                        font-bold tracking-tight
                        transition-all duration-500
                    `}
                >
                    {t('app.name')}
                </span>
            )}
        </a>
    );
}