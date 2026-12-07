import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

/**
 * Local Vite dev middleware that mounts Vercel's /api/analyze serverless handler
 * during `npm run dev`, eliminating 404 errors when testing locally without `vercel dev`.
 */
function briefreadyLocalApiPlugin() {
  return {
    name: 'briefready-local-api',
    configureServer(server) {
      // Load .env / .env.local values into process.env for api/analyze.js
      const env = loadEnv(server.config.mode, process.cwd(), '');
      if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
      }
      if (env.GEMINI_API_KEY_BACKUP && !process.env.GEMINI_API_KEY_BACKUP) {
        process.env.GEMINI_API_KEY_BACKUP = env.GEMINI_API_KEY_BACKUP;
      }

      server.middlewares.use('/api/analyze', async (req, res) => {
        try {
          // Read incoming request body (supports JSON payloads up to ~6 MB for base64 attachments)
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

          const { default: handler } = await server.ssrLoadModule('/api/analyze.js');
          await handler(vercelReq, vercelRes);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err?.message || 'Local /api/analyze middleware execution failed.',
              code: 'LOCAL_DEV_MIDDLEWARE_ERROR',
            })
          );
        }
      });
    },
  };
}

// Vite configuration with React, Tailwind CSS v4, and local /api/analyze dev support
export default defineConfig({
  plugins: [react(), tailwindcss(), briefreadyLocalApiPlugin()],
});
