import { type IncomingMessage } from 'node:http';
import { type Middleware } from '../middleware';

export function jsonParser(limit: number = 1024 * 1024): Middleware {
  return async function (req, res, next) {
    if (['PUT', 'POST', 'PATCH'].includes(req.method!)) {
      const contentType = req.headers['content-type'] || '';
      if (contentType.includes('application/json')) {
        try {
          // 为req注入body
          req.body = await readBody(req, limit);
        } catch (error) {
          res.writeHead(400, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ error: (error as Error).message }));
          return;
        }
      }
    }
    req.body = req.body || {};
    await next();
  };
}

function readBody(req: IncomingMessage, limit: number): {} {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size >= limit) {
        req.destroy();
        reject(new Error('请求体大小超出限制'));
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('无效的 JSON 格式'));
      }
    });

    req.on('error', reject);
  });
}
