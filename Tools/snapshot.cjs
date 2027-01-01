const fs = require('node:fs');
const { load } = require('cheerio');
const dir = 'build/center';
fs.mkdirSync(dir, { recursive: true });
const base = 'https://imamalicenter.org';
const queue = new Set(['/', '/api/content', '/service-form-config.json']);
async function get(path) {
  const res = await fetch(base + path, { signal: AbortSignal.timeout(25000) });
  if (!res.ok || new URL(res.url).origin !== base) throw Error(path + ' ' + res.status);
  const raw = await res.text();
  const name = path.endsWith('/')
    ? (path.slice(1, -1) || 'home') + '.html'
    : path.slice(1).replaceAll('/', '-');
  fs.writeFileSync(dir + '/' + name, raw);
  if (path.endsWith('/')) {
    const $ = load(raw);
    $('a[href]').each((_, a) => {
      const u = new URL($(a).attr('href'), res.url);
      if (u.origin === base && /^\/[a-z0-9-]+\/?$/.test(u.pathname))
        queue.add(u.pathname.replace(/\/?$/, '/'));
    });
  }
}
(async () => {
  let start = 0;
  while (start < queue.size) {
    const chunk = [...queue].slice(start, start + 5);
    start += chunk.length;
    await Promise.all(
      chunk.map((p) =>
        get(p).catch((e) => {
          console.error(e.message);
          process.exitCode = 1;
        }),
      ),
    );
  }
  if (!process.exitCode)
    fs.writeFileSync(
      dir + '/pages.json',
      JSON.stringify(
        [...queue]
          .filter((route) => route.endsWith('/'))
          .map((route) => (route.slice(1, -1) || 'home') + '.html')
          .sort(),
      ),
    );
  console.log('Checked', queue.size, 'resources');
})();
