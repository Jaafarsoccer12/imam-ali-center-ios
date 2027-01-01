const gateway = import('./center.mjs');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../App/Resources/Content');
const port = process.env.IAC_PREVIEW_PORT === '3103' ? 3103 : 3104;
const allowed = new Set([
  'index.html',
  'app.css',
  'library.js',
  'navigation.js',
  'time.js',
  'app.js',
  'actions.js',
  'mark.png',
]);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};
http
  .createServer((req, res) => {
    if(req.url.startsWith('/api/iac/'))return gateway.then(({centerAPI})=>centerAPI(req,res,()=>res.writeHead(404).end()));
    const file = req.url.split('?')[0].slice(1) || 'index.html';
    const host = req.headers.host;
    if (
      !['127.0.0.1:' + port, 'localhost:' + port].includes(host) ||
      !['GET', 'HEAD'].includes(req.method) ||
      (!allowed.has(file) && !/^assets\/[\w-]+\.(?:jpe?g|png|webp)$/.test(file))
    ) {
      res.writeHead(404).end();
      return;
    }
    const stream = fs.createReadStream(path.join(root, file));
    stream.on('error', () => res.writeHead(404).end());
    stream.on('open', () => {
      res.writeHead(200, {
        'Content-Type': types[path.extname(file)],
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-cache',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      });
      stream.pipe(res);
    });
  })
  .listen(port, '127.0.0.1', () =>
    console.log('Imam Ali Center preview at http://127.0.0.1:' + port + '/'),
  );
