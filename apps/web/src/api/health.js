export async function getHealth(signal) {
  const start = performance.now();
  const response = await fetch('/api/health', { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const data = await response.json();
  if (data.status !== 'ok' || typeof data.service !== 'string') {
    throw new Error('健康检查返回了无效的数据');
  }
  return { ...data, latencyMs: Math.round(performance.now() - start) };
}
