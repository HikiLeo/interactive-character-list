import { createServer } from 'node:http';
import sirv from 'sirv';
import { catalog } from './catalog.mts';
const files = sirv('dist', {
  etag: true,
  setHeaders(res) {
    res.setHeader('Cache-Control', 'no-cache');
  },
});
createServer((req, res) => catalog(req, res, () => files(req, res))).listen(
  Number(process.env.PORT ?? 8080),
);
