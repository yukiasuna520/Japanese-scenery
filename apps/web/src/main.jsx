import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initializeTheme } from './appearance.js';

const root = createRoot(document.getElementById('root'));
const statusView = new URLSearchParams(location.search).get('view') === 'health';
if (statusView) document.title = 'Moniter · 服务监控';
else initializeTheme();

const app = statusView ? import('./ServiceStatus.jsx') : import('./App.jsx');
app.then(({ default: App }) => {
  root.render(<StrictMode><App /></StrictMode>);
});
