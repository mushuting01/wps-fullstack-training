import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            '/api': {
                target: 'http://localhost:3000',
                changeOrigin: true,
            },
        },
    },
    // 👇 核心：强制 esbuild 跳过所有 TS 类型检查
    esbuild: {
        tsconfigRaw: {
            compilerOptions: {
                strict: false,
                noImplicitAny: false
            }
        }
    }
});
