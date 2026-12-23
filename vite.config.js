import { defineConfig, loadEnv } from 'vite';
import ornamentsHandler from './api/ornaments.js';
import ornamentByIdHandler from './api/ornaments/[id].js';

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) {
        req.destroy();
        reject(new Error('Body terlalu besar.'));
      }
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

function localApiPlugin() {
  return {
    name: 'local-api-routes',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = new URL(req.url, 'http://localhost').pathname;
        const collection = pathname === '/api/ornaments';
        const itemMatch = pathname.match(/^\/api\/ornaments\/([^/]+)$/);
        if (!collection && !itemMatch) {
          next();
          return;
        }

        res.status = (code) => {
          res.statusCode = code;
          return res;
        };
        res.json = (data) => {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
          return res;
        };

        try {
          if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
            req.body = await readRequestBody(req);
          }
          if (collection) {
            req.query = {};
            await ornamentsHandler(req, res);
          } else {
            req.query = { id: decodeURIComponent(itemMatch[1]) };
            await ornamentByIdHandler(req, res);
          }
        } catch (err) {
          if (!res.headersSent) {
            res.status(500).json({ error: err?.message || 'Terjadi kesalahan server.' });
          }
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const [key, value] of Object.entries(env)) {
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }

  return {
    plugins: [localApiPlugin()],
    build: {
      target: 'esnext',
      outDir: 'dist',
    },
    test: {
      environment: 'node',
    },
  };
});
