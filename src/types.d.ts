import 'node:http';

declare module 'node:http' {
  interface IncomingMessage {
    body?: any;
    params?: any;
    query?: any;
  }
}
