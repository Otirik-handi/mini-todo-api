import { ServerResponse } from 'node:http';

export function sendJSON(res: ServerResponse, status: number, data: any = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}
