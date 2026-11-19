import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { createPromiseMeApp } from './src/server/createApp.ts';
import { GlobalSyncEvent } from './src/types/manhwa.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  let wssRef: WebSocketServer | null = null;

  const broadcast = (event: GlobalSyncEvent): void => {
    if (!wssRef) return;
    const payload = JSON.stringify(event);
    for (const client of wssRef.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  };

  const { app } = createPromiseMeApp({
    wsEnabled: true,
    getOnlineUsers: () => wssRef?.clients.size ?? 1,
    broadcast,
  });

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  wssRef = wss;

  wss.on('connection', (ws) => {
    ws.send(
      JSON.stringify({
        type: 'connected',
        onlineCount: wss.clients.size,
      } satisfies GlobalSyncEvent)
    );
    broadcast({ type: 'presence:count', onlineCount: wss.clients.size });

    ws.on('close', () => {
      broadcast({ type: 'presence:count', onlineCount: wss.clients.size });
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`promiseme.com server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
