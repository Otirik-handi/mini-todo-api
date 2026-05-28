// 为 Router 添加以下功能：
// 支持查询参数（?page=1&limit=10）
// 支持路由分组/前缀（如 /api/v1/todos）
// 添加 PATCH 方法支持

// router.ts
import { IncomingMessage, ServerResponse } from 'node:http';

export class Router {
  routes: route[];
  prefix: string;

  constructor(prefix: string = '') {
    this.routes = [];

    if (prefix.endsWith('/')) prefix = prefix.slice(0, prefix.length - 1);
    this.prefix = prefix;
  }

  // 分组/前缀功能
  group(prefix: string, fn: (u: Router) => void): Router {
    const fullPrefix = this.prefix + prefix;
    const subRouter = new Router(fullPrefix);
    fn(subRouter);
    // 将子路由合并到父路由
    for (const r of subRouter.routes) {
      this.routes.push(r);
    }
    return this;
  }

  // 注册路由
  private register(method: HTTP_METHOD, path: string, handler: Handler) {
    const fullpath = this.prefix + path;
    this.routes.push({ method, path: fullpath, handler });
  }
  get(path: string, handler: Handler) {
    this.register('GET', path, handler);
  }
  post(path: string, handler: Handler) {
    this.register('POST', path, handler);
  }
  put(path: string, handler: Handler) {
    this.register('PUT', path, handler);
  }
  delete(path: string, handler: Handler) {
    this.register('DELETE', path, handler);
  }
  patch(path: string, handler: Handler) {
    this.register('PATCH', path, handler);
  }

  // 匹配路由
  match(method: string, urlOrPathname: string) {
    let [pathname, queryString = ''] = urlOrPathname.split('?');
    const query = Object.fromEntries(new URLSearchParams(queryString));

    for (const route of this.routes) {
      if (route.method !== method) continue;
      const params = this.matchPath(pathname, route.path);

      if (params !== null) return { handler: route.handler, params, query };
    }
    return null;
  }

  // 路径匹配，支持:id参数
  private matchPath(requestPath: string, routePath: string) {
    const routeParts = routePath.split('/').filter(Boolean);
    const requestParts = requestPath.split('/').filter(Boolean);
    const len = requestParts.length;

    if (len !== routeParts.length) return null;

    const params = {} as { [key: string]: any };

    for (let i = 0; i < len; i++) {
      if (routeParts[i].startsWith(':')) {
        const paramName = routeParts[i].slice(1);
        params[paramName] = requestParts[i];
      } else if (routeParts[i] !== requestParts[i]) {
        return null;
      }
    }

    return params;
  }
}

type Handler =
  | ((req: IncomingMessage, res: ServerResponse) => void)
  | ((req: IncomingMessage, res: ServerResponse) => Promise<void>);

type route = {
  method: HTTP_METHOD;
  path: string;
  handler: Handler;
};

type HTTP_METHOD =
  | 'GET'
  | 'POST'
  | 'PUT'
  | 'DELETE'
  | 'OPTIONS'
  | 'HEAD'
  | 'PATCH'
  | 'TRACE'
  | 'CONNECT';
