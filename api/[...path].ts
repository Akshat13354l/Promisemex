import type { IncomingMessage, ServerResponse } from 'node:http';
import { createPromiseMeApp } from '../src/server/createApp.ts';
import { normalizeVercelApiUrl } from '../src/utils/manhwaLogic.ts';

const { app } = createPromiseMeApp({
  wsEnabled: false,
});

export default function handler(
  req: IncomingMessage & { url?: string },
  res: ServerResponse
): void {
  req.url = normalizeVercelApiUrl(req.url);
  app(req as unknown as Parameters<typeof app>[0], res as unknown as Parameters<typeof app>[1]);
}
