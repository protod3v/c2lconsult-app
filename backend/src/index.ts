import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { uploadRoutes } from './routes/upload';
import { dataRoutes } from './routes/data';
import { processRoutes } from './routes/process';
import { graphRoutes } from './routes/graph';
import { statsRoutes } from './routes/stats';
import { testStatsRoutes } from './routes/stats.test';

const app = new Elysia()
  .use(cors())
  .use(uploadRoutes)
  .use(dataRoutes)
  .use(processRoutes)
  .use(graphRoutes)
  .use(statsRoutes)
  .use(testStatsRoutes)
  .get('/', () => 'Hello from C2L Consult API')
  .get('/health', () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
  }))
  .listen(process.env.PORT || 8080);

console.log(
  `🦊 Elysia is running at http://${app.server?.hostname}:${app.server?.port}`
);

export type App = typeof app;
