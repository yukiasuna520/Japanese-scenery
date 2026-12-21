import './service-status.css';
import { refreshIntervalSeconds, useHealth } from './hooks/useHealth.js';

const statusLabels = { pending: '等待检查', ok: '在线', error: '不可用' };
const timeFormat = new Intl.DateTimeFormat('zh-CN', {
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

export default function ServiceStatus() {
  const { status, data, checkedAt, detail, isRefreshing, refresh } = useHealth();

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none"><path d="M2 12h5l3-6 4 12 3-6h5" /></svg>
          </span>
          Moniter
        </div>
        <span className="topbar-meta">本地工作台</span>
      </header>

      <main>
        <section className="intro" aria-labelledby="title">
          <div>
            <p className="eyebrow">OVERVIEW / 01</p>
            <h1 id="title">服务概览</h1>
            <p className="intro-text">查看 Moniter 后端的连接状态与响应耗时。</p>
          </div>
          <button type="button" onClick={refresh} disabled={isRefreshing}>
            {isRefreshing ? '检查中…' : '立即检查'}
          </button>
        </section>

        <section className="panel" aria-labelledby="api-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">HEALTH CHECK</p>
              <h2 id="api-title">后端 API</h2>
            </div>
            <span className={`badge ${status}`} role="status">{statusLabels[status]}</span>
          </div>
          <dl className="metrics">
            <div><dt>响应耗时</dt><dd>{data ? `${data.latencyMs} ms` : '—'}</dd></div>
            <div><dt>最近检查</dt><dd>{checkedAt ? timeFormat.format(checkedAt) : '—'}</dd></div>
            <div><dt>检查接口</dt><dd><code>/api/health</code></dd></div>
          </dl>
          {status === 'error' && (
            <p className="notice">未能连接健康检查接口（{detail}）。请确认后端已启动后重试。</p>
          )}
        </section>
        <p className="footnote">页面打开时每 {refreshIntervalSeconds} 秒检查一次 · 仅检查本项目的后端 API</p>
      </main>
    </div>
  );
}
