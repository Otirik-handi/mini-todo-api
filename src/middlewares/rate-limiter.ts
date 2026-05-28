// 实现一个 Rate Limiting 中间件：
// 同一 IP 在 1 分钟内最多请求 60 次
// app.use(rateLimiter( windowMs: 60000, max: 60 ));
// 要求：
// 基于客户端 IP 限流
// 超限时返回 429 状态码
// 响应头包含 X-RateLimit-Limit、X-RateLimit-Remaining、X-RateLimit-Reset

import { type ServerResponse } from 'node:http';
import { Middleware } from '../middleware';

export function rateLimiter(windowMs: number, max: number): Middleware {
  const clientMap = new Map<string, { count: number; resetTime: number }>();

  function setHeaders(
    res: ServerResponse,
    remaining: number,
    resetTime: number,
  ) {
    res.setHeader('x-ratelimit-limit', max);
    res.setHeader('x-ratelimit-remaining', Math.max(0, remaining));
    res.setHeader('x-ratelimit-reset', Math.ceil(resetTime / 1000));
  }

  return async function (req, res, next) {
    const clientIP = req.socket.remoteAddress;

    if (clientIP == null) {
      res.writeHead(400);
      res.end();
      return;
    }

    const now = Date.now();

    if (!clientMap.has(clientIP)) {
      clientMap.set(clientIP, { count: 1, resetTime: now + windowMs });
      setHeaders(res, max - 1, now + windowMs);
      return next();
    }

    const info = clientMap.get(clientIP)!;

    if (now > info.resetTime) {
      info.count = 1;
      info.resetTime = now + windowMs;
      setHeaders(res, max - 1, info.resetTime);
      return next();
    }

    if (info.count >= max) {
      setHeaders(res, 0, info.resetTime);
      res.writeHead(429, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: '请求次数过多!' }));
      return;
    }

    info.count++;
    setHeaders(res, max - info.count, info.resetTime);
    return next();
  };
}
