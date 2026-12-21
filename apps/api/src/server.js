import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openSceneryDb } from './scenery-db.js';

const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(envFile)) loadEnvFile(envFile);

const host = process.env.HOST ?? '0.0.0.0';
const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('API_PORT 必须是 1 到 65535 之间的整数。');
}

const webRoot = process.argv.includes('--serve-web')
  ? fileURLToPath(new URL('../../web/dist/', import.meta.url))
  : undefined;
if (webRoot && !existsSync(new URL('../../web/dist/index.html', import.meta.url))) {
  throw new Error('未找到前端构建产物。请先在项目根目录运行 npm run build。');
}

const catalog = openSceneryDb();
const server = createApp({ webRoot, catalog }).listen(port, host, () => {
  console.log(`Moniter API: http://${host}:${port}/api/health`);
  if (webRoot) console.log(`Moniter Web: http://${host}:${port}/`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => catalog.close()));
}
