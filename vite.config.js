import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

const LOCAL_API_ROUTES = {
  '/api/analyze': '/api/analyze.js',
  '/api/auth': '/api/auth.js',
  '/api/history': '/api/history.js',
};

/**
 * Local Vite dev middleware that mounts Vercel's /api/* serverless handlers
 * (/api/analyze, /api/auth, /api/history) during `npm run dev`.
 */
function briefreadyLocalApiPlugin() {
  return {
    name: 'briefready-local-api',
    configureServer(server) {
      // Load .env / .env.local values into process.env for local serverless handlers
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const key of ['GEMINI_API_KEY', 'GEMINI_API_KEY_BACKUP', 'MONGODB_URI', 'JWT_SECRET']) {
        if (env[key] && !process.env[key]) {
          process.env[key] = env[key];
        }
      }

      server.middlewares.use(async (req, res, next) => {
        const parsedUrl = new URL(req.url || '/', 'http://localhost');
        const modulePath = LOCAL_API_ROUTES[parsedUrl.pathname];

        if (!modulePath) {
          return next();
        }

        try {
          const chunks = [];
          for await (const chunk of req) {
            chunks.push(chunk);
          }
          const rawBody = Buffer.concat(chunks).toString('utf8');

          let parsedBody = rawBody;
          if (rawBody) {
            try {
              parsedBody = JSON.parse(rawBody);
            } catch {
              parsedBody = rawBody;
            }
          }

          const vercelReq = {
            method: req.method,
            headers: req.headers,
            query: Object.fromEntries(parsedUrl.searchParams.entries()),
            body: parsedBody,
          };

          const vercelRes = {
            statusCode: 200,
            status(code) {
              this.statusCode = code;
              return this;
            },
            json(payload) {
              res.statusCode = this.statusCode;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(payload));
              return this;
            },
          };

          const { default: handler } = await server.ssrLoadModule(modulePath);
          await handler(vercelReq, vercelRes);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err?.message || `Local ${parsedUrl.pathname} middleware execution failed.`,
              code: 'LOCAL_DEV_MIDDLEWARE_ERROR',
            })
          );
        }
      });
    },
  };
}

// Vite configuration with React, Tailwind CSS v4, and local /api/* dev support
export default defineConfig({
  plugins: [react(), tailwindcss(), briefreadyLocalApiPlugin()],
});
