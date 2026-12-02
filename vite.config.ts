import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const API_PATHS = ['id-card-ocr', 'passport-ocr', 'health', 'requests', 'login', 'register', 'me','stats','requests'];

export default defineConfig(({ mode }) => {
    // '' prefix = load every var, not just VITE_*
    const env = loadEnv(mode, '.', '');
    const target = env.VITE_API_URL || 'http://localhost:8001';

    return {
        plugins: [react(), tailwindcss()],
        server: {
            proxy: {
                // one regex key instead of one entry per path
                [`^/(${API_PATHS.join('|')})(/|$|\\?)`]: {
                    target,
                    changeOrigin: true,
                },
            },
        },
    };
});