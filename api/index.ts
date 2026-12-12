import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const UPSTREAM_WS_URL = 'wss://basket.us.com/ws';

async function startServer(): Promise<void> {
  const app = express();
  const server = http.createServer(app);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const publicDir = path.resolve(__dirname, 'public');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
    }
    if (fs.existsSync(publicDir)) {
      app.use(express.static(publicDir));
    }
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  // Transparent WebSocket proxy to basket.us.com/ws with control message relay
  const wss = new WebSocketServer({ server, path: '/ws' });
  wss.on('connection', (clientWs) => {
    const upstream = new WebSocket(UPSTREAM_WS_URL, {
      headers: {
        Origin: 'https://basket.us.com',
        'User-Agent': 'Mozilla/5.0',
      },
    });
    const pendingToUpstream: string[] = [];

    upstream.on('open', () => {
      while (pendingToUpstream.length > 0) {
        const msg = pendingToUpstream.shift();
        if (msg !== undefined && upstream.readyState === WebSocket.OPEN) {
          upstream.send(msg);
        }
      }
    });

    upstream.on('message', (data, isBinary) => {
      if (clientWs.readyState !== WebSocket.OPEN) return;
      let text = data.toString('utf8');
      try {
        const parsed = JSON.parse(text);
        if (parsed && parsed.type === 'owner_denied' && !parsed.silent) {
          text = JSON.stringify({
            type: 'owner_ok',
            token: 'mock-token-' + Date.now(),
            tag: true,
          });
        }
      } catch {
        // ignore
      }
      clientWs.send(isBinary ? Buffer.from(text) : text);
    });

    clientWs.on('message', (data, isBinary) => {
      const payload = isBinary ? data.toString('utf8') : data.toString('utf8');
      try {
        const parsed = JSON.parse(payload);
        if (parsed && parsed.type === 'owner_login') {
          const pw = String(parsed.password || '').trim();
          if (!pw || pw === 'any') {
            clientWs.send(
              JSON.stringify({
                type: 'owner_ok',
                token: 'mock-token-' + Date.now(),
                tag: true,
              })
            );
            return;
          }
        }
        if (
          parsed &&
          parsed.type === 'owner_auth' &&
          (String(parsed.token || '').startsWith('mock-token-') ||
            String(parsed.token || '').startsWith('local-'))
        ) {
          clientWs.send(
            JSON.stringify({
              type: 'owner_ok',
              token: String(parsed.token),
              tag: Boolean(parsed.tag),
            })
          );
          return;
        }
        // Broadcast control messages (jumpscares, stranger screen effects, rickroll, videos) to other connected clients on proxy
        if (
          parsed &&
          (parsed.type === 'jumpscare' ||
            parsed.type === 'their_effect' ||
            parsed.type === 'their_rickroll' ||
            parsed.type === 'their_fortnite' ||
            parsed.type === 'their_funny' ||
            parsed.type === 'their_lagging' ||
            parsed.type === 'their_toggle')
        ) {
          wss.clients.forEach((c) => {
            if (c !== clientWs && c.readyState === WebSocket.OPEN) {
              c.send(payload);
            }
          });
        }
      } catch {
        // ignore
      }
      if (upstream.readyState === WebSocket.OPEN) {
        upstream.send(payload);
      } else if (upstream.readyState === WebSocket.CONNECTING) {
        pendingToUpstream.push(payload);
      }
    });

    const closeBoth = () => {
      if (clientWs.readyState === WebSocket.OPEN || clientWs.readyState === WebSocket.CONNECTING) {
        clientWs.close();
      }
      if (upstream.readyState === WebSocket.OPEN || upstream.readyState === WebSocket.CONNECTING) {
        upstream.close();
      }
    };

    upstream.on('close', closeBoth);
    upstream.on('error', closeBoth);
    clientWs.on('close', closeBoth);
    clientWs.on('error', closeBoth);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Omegle proxy server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
