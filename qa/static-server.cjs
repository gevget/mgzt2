const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { extname, resolve, sep } = require('node:path');

const root = resolve(__dirname, '..');
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png',
};

async function serve(port = 8080) {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const path = resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
      if (!path.startsWith(root + sep) || !mime[extname(path)]) {
        res.writeHead(404).end();
        return;
      }
      const bytes = await readFile(path);
      res.setHeader('Content-Type', mime[extname(path)]);
      res.end(bytes);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', ok);
  });
  return server;
}
module.exports = serve;
if (require.main === module) {
  serve(Number(process.argv[2] ?? 8080))
    .then(server => console.log('http://127.0.0.1:' + server.address().port + '/'));
}
