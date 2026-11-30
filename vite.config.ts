import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// export default defineConfig({
//     plugins: [
//         react(),
//         tailwindcss(),
//     ]
// });

const API = 'http://localhost:8001';
export default defineConfig({
    plugins: [react(), tailwindcss()],
    server: {
        proxy: { 
            '/id-card-ocr': API, 
            '/passport-ocr': API, 
            '/health': API,
            '/requests': API,
            '/login': API,
            '/register':API,
            '/me': API, },
    },
});