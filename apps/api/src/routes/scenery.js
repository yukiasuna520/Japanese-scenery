import { Router } from 'express';

export function createSceneryRouter(catalog) {
  const router = Router();
  router.get('/scenery/explore', (_request, response) => {
    response.set('Cache-Control', 'no-store').json(catalog.explore());
  });
  return router;
}