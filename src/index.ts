import http from 'node:http';
import { MiddlewareEngine } from './middleware';
import { errorHandler } from './middlewares/error-handler';
import { logger } from './middlewares/logger';
import { rateLimiter } from './middlewares/rate-limiter';
import { cors } from './middlewares/cors';
import { jsonParser } from './middlewares/json-parser';
import { NotFoundError } from './errors/app-errors';
import router from './routes/todos';

// ============ 注册中间件（顺序很重要！）============
const app = new MiddlewareEngine();
app.use(errorHandler()); // 最外层，捕获所有错误
app.use(logger()); // 请求日志
app.use(rateLimiter(60000, 5)); // 限流：1分钟5次（测试用低阈值）
app.use(cors()); // CORS
app.use(jsonParser()); // JSON 解析

// ============ 路由中间件 ============
app.use(async (req, res, next) => {
  const url = new URL(req.url!, `http://${req.headers.host}`);
  const match = router.match(req.method!, url.pathname);

  if (match) {
    req.params = match.params;
    req.query = Object.fromEntries(url.searchParams);
    await match.handler(req, res);
  } else {
    throw new NotFoundError(`路由 ${req.method} ${url.pathname}`);
  }
});

// ============ 启动服务器 ============
const PORT = process.env.PORT || 3000;
const server = http.createServer((req, res) => app.execute(req, res));
server.listen(PORT, () => {
  console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
});
server.on('error', (error) => {
  console.log(`服务器启动错误 ${error.message}`);
});
