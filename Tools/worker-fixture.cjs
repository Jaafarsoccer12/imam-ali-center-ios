// Optional integration test. Point IAC_WORKER at the local IAC website's src/index.mjs.
// Never open a network connection, provision credentials or write to the website's database.
const { DatabaseSync } = require('node:sqlite');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { Readable } = require('node:stream');
const assert = require('node:assert/strict');

module.exports = async function verifyLocalInbox(page, { action, payload }, file) {
  const db = new DatabaseSync(':memory:');
  const original = global.fetch;
  global.fetch = async () => { throw Error('Network disabled for local inbox tests'); };
  try {
    const url = pathToFileURL(file);
    const { default: worker } = await import(url);
    const { createCenterAPI } = await import('./center.mjs');
    for (const migration of ['0001_content', '0002_service_requests'])
      db.exec(readFileSync(new URL('../migrations/' + migration + '.sql', url), 'utf8'));
    const DB = { prepare(sql) {
      const stmt = db.prepare(sql);
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        async first() { return stmt.get(...args) ?? null; },
        async run() { return stmt.run(...args); },
      };
    } };
    const env = { DB, BUCKET: {}, CF_ACCESS_AUD: 'local', CF_ACCESS_TEAM_DOMAIN: 'local' };
    const ctx = { waitUntil() {} };
    const hash = createHash('sha256').update('test-onlyFAKE1').digest('hex');
    db.prepare('INSERT INTO captchas VALUES (?, ?, ?)').run('test-only', hash, Date.now() + 60000);
    const relay = createCenterAPI(async (target, opts) => {
      const request = new Request(target, opts);
      assert.equal(request.headers.get('origin'), 'https://imamalicenter.org');
      return worker.fetch(request, env, ctx);
    });
    const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(payload))]), {
      url: '/api/iac/' + action, method: 'POST',
      headers: { host: 'localhost:3104', origin: 'http://localhost:3104',
        'content-type': 'application/json', 'x-iac-client': 'center-app' },
    });
    let status, receipt;
    await relay(req, { writeHead(code) { status = code; }, end(text) { receipt = JSON.parse(text); } });
    assert.equal(status, 200, page + ' ' + (receipt.error || 'missing response'));
    assert.deepEqual(receipt, { received: true, reference: payload.id.slice(0, 8).toUpperCase() });
    const record = db.prepare('SELECT payload FROM service_requests WHERE id = ?').get(payload.id);
    const stored = JSON.parse(record.payload);
    assert.ok(stored._consent.includes('marketing email opt-in: ' + (payload.marketingConsent ? 'yes' : 'no')));
    for (const [key, value] of Object.entries(payload.fields)) assert.equal(stored[key], value, page + ' ' + key);
  } finally {
    db.close();
    global.fetch = original;
  }
};
