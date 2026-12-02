// Tiny static server for local play-testing (Node 22, standard library
// only): `node serve.ts` serves game/ at http://localhost:8080.
// Development convenience only — the entry is the static files in game/.
import { createReadStream, stat } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const port = Number(process.argv[2] || 8080);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  const path = join(root, decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html');
  if (!path.startsWith(root)) { res.writeHead(403); res.end(); return; }
  // Check the file first: answering 404 after writeHead(200) crashes the server.
  stat(path, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
    createReadStream(path).pipe(res);
  });
});

server.listen(port, () => console.log('emberfall at http://localhost:' + port));
