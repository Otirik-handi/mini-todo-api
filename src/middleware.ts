import { type IncomingMessage, type ServerResponse } from 'node:http';

export type Middleware = (
  req: IncomingMessage,
  res: ServerResponse,
  next: () => Promise<void>,
) => Promise<void>;

export class MiddlewareEngine {
  middlewares: Middleware[];

  constructor() {
    this.middlewares = [];
  }

  use(middleware: Middleware) {
    this.middlewares.push(middleware);
  }

  async execute(req: IncomingMessage, res: ServerResponse) {
    let index = 0;
    const next = async () => {
      if (index >= this.middlewares.length) return;
      const middleware = this.middlewares[index++];
      await middleware(req, res, next);
    };
    await next();
  }
}
