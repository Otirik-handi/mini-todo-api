import { type Middleware } from '../middleware';

export function logger(): Middleware {
  return async function (req, res, next) {
    const start = Date.now();
    const { method, url } = req;

    res.on('finish', () => {
      const duration = Date.now() - start;
      const status = res.statusCode;
      console.log(`${status} ${method} ${url} — ${duration}ms`);
    });

    await next();
  };
}
