import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Paths sent to the Python server. Everything else is served by Vite.
const API_PATHS = ['api', 'id-card-ocr', 'passport-ocr', 'health', 'requests', 'stats'];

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