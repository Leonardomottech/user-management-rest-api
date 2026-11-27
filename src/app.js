import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { readFileSync } from 'node:fs';
import { ApiError, handleError } from './middlewares/errors.js';
import { createUsersRouter } from './routes/users.js';

const openapi = JSON.parse(readFileSync(new URL('../docs/openapi.json', import.meta.url), 'utf8'));

export function createApp(users) {
  const app = express();
  app.disable('x-powered-by');

  app.get('/', (_req, res) => res.send('Bem-vindo à página inicial da nossa API!'));
  app.get('/openapi.json', (_req, res) => res.json(openapi));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi, {
    swaggerOptions: { validatorUrl: null }
  }));
  app.use('/users', createUsersRouter(users));

  app.use((_req, _res, next) => next(new ApiError(404, 'Rota não encontrada.')));
  app.use(handleError);
  return app;
}
