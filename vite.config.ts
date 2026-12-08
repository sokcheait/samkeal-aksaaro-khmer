import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const API_PATHS = [
    'api',
    'id-card-ocr',
    'passport-ocr',
    'health',
    'requests',
    'stats',
];

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    const target = env.VITE_API_URL || 'http://localhost:8001';
    const isDocker = env.VITE_APP_ENV === 'docker';

    return {
        publicDir: '../public',

        plugins: [
            react(),
            tailwindcss(),
        ],

        // Production URL prefix
        base: isDocker ? '/react-tsx/' : '/',

        server: {
            host: '0.0.0.0',
            port: 5173,
            proxy: {
                [`^/(${API_PATHS.join('|')})(/|$|\\?)`]: {
                    target,
                    changeOrigin: true,
                },
            },
        },
    };
});