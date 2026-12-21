import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));

function readPort(value, key, fallback) {
  const port = Number(value ?? fallback);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${key} 必须是 1 到 65535 之间的整数。`);
  }
  return port;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, projectRoot, '');
  const webPort = readPort(env.WEB_PORT, 'WEB_PORT', 5173);
  const apiPort = readPort(env.API_PORT, 'API_PORT', 3001);

  return {
    plugins: [react()],
    server: {
      host: env.HOST || '127.0.0.1',
      port: webPort,
      strictPort: true,
      proxy: { '/api': `http://127.0.0.1:${apiPort}` },
    },
  };
});
