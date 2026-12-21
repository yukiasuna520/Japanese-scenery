import express from 'express';
import { healthRouter } from './routes/health.js';
import { createWeatherLookup, createWeatherRouter } from './routes/weather.js';
import { createSceneryRouter } from './routes/scenery.js';
import { createMapLookupRouter } from './routes/map-lookup.js';
import { createSceneryGuideRouter } from './routes/scenery-guide.js';

export function createApp({ webRoot, weather, catalog, mapLookup, guide } = {}) {
  const app = express();
  app.disable('x-powered-by');

  app.use('/api', healthRouter);
  const lookupWeather = createWeatherLookup(weather);
  app.use('/api', createWeatherRouter(lookupWeather));
  app.use('/api', createMapLookupRouter({ store: catalog, ...mapLookup }));
  if (catalog) {
    app.use('/api', createSceneryRouter(catalog));
    app.use('/api', createSceneryGuideRouter(catalog, { ...guide, lookupWeather }));
  }
  app.use('/api', (_request, response) => {
    response.status(404).json({ error: 'API_NOT_FOUND' });
  });

  if (webRoot) app.use(express.static(webRoot));
  app.use((_request, response) => {
    response.status(404).type('text').send('Not found');
  });
  return app;
}
