import { useCallback, useEffect, useRef, useState } from 'react';
import { getHealth } from '../api/health.js';

export const refreshIntervalSeconds = 15;

export function useHealth() {
  const inFlight = useRef(null);
  const [result, setResult] = useState({ status: 'pending' });
  const [isRefreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    const controller = new AbortController();
    inFlight.current = controller;
    setRefreshing(true);

    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);
      const data = await getHealth(signal);
      if (!controller.signal.aborted) {
        setResult({ status: 'ok', data, checkedAt: new Date() });
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        const detail = error.name === 'TimeoutError' ? '请求超时' : error.message;
        setResult({ status: 'error', detail, checkedAt: new Date() });
      }
    } finally {
      if (inFlight.current === controller) {
        inFlight.current = null;
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, refreshIntervalSeconds * 1000);
    return () => {
      clearInterval(timer);
      inFlight.current?.abort();
      inFlight.current = null;
    };
  }, [refresh]);

  return { ...result, isRefreshing, refresh };
}
