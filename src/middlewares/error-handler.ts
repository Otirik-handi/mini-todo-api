import { Middleware } from '../middleware';
import { AppError } from '../errors';

export function errorHandler(): Middleware {
  return async (req, res, next) => {
    try {
      await next();
    } catch (error: any) {
      console.error('❌ 未捕获的错误:', error);

      const statusCode = error.statusCode || 500;
      const message = statusCode === 500 ? '服务器内部错误' : error.message;

      res.writeHead(statusCode, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: message,
          ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
        }),
      );
    }
  };
}
