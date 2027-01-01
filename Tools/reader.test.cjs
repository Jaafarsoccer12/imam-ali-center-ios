const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { JSDOM } = require('jsdom');
const { Script } = require('node:vm');

const root = path.join(__dirname, '../App/Resources/Content');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const entry = pathToFileURL(path.join(root, 'index.html')).href;
const html = read('index.html');
const scripts = [...html.matchAll(/<script defer src="([^"]+)"/g)].map(([, file]) =>
  new Script(read(file), { filename: file }));
function reader(t, page) {
  const dom = new JSDOM(html, {
    url: entry + '#reader=https://imamalicenter.org/' + page, runScripts: 'outside-only',
  });
  const { window } = dom;
  t.after(() => window.close());
  const calls = [], errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.webkit = { messageHandlers: { centerForms: { async postMessage(message) {
    calls.push(message);
    if (message.action === 'verify') return { id: 'test-only', image: 'data:image/png;base64,AA==' };
    return { received: true, reference: message.payload.id.slice(0, 8).toUpperCase() };
  } } } };
  for (const script of scripts) script.runInContext(dom.getInternalVMContext());
  t.after(() => assert.deepEqual(errors, []));
  return { window, document: window.document, calls };
}

test('Bundled iOS reader renders all articles and local assets without external pages', t => {
  const { window, document, calls } = reader(t, 'app-privacy/');
  const keys = JSON.parse(window.eval('JSON.stringify(Object.keys(library.pages))'));
  const routes = new Set([...keys, 'forms', 'channels', 'app-privacy', 'wisdom', 'visit', 'home', 'programs', 'explore']);
  const checked = new Set();
  for (const route of routes) {
    window.route(route, true);
    const view = document.querySelector('main');
    assert.ok(view.textContent.trim(), route);
    assert.equal(view.querySelector('iframe, a[href], [data-play], input[type=file], [data-copy*="square.site"]'), null, route);
    for (const el of view.querySelectorAll('img')) {
      const src = el.getAttribute('src');
      assert.ok(src.startsWith('assets/') && fs.existsSync(path.join(root, src)), route + ': ' + src);
    }
    for (const link of view.querySelectorAll('[data-go]')) {
      const key = window.resolvePath(link.dataset.go).key;
      assert.ok(routes.has(key), route + ' -> ' + link.dataset.go);
      checked.add(link.dataset.go);
    }
    if (route === 'visit') assert.ok(view.querySelector('[data-go="app-privacy"]'));
    if (route === 'app-privacy') assert.match(view.textContent, /deletion/);
    if (route === 'membership') assert.match(view.textContent, /Send a membership inquiry/);
    if (route === 'donate') assert.equal(view.querySelector('input'), null);
  }
  for (const route of checked) {
    window.route(route, true);
    const anchor = window.resolvePath(route).anchor;
    if (anchor) assert.ok(document.getElementById(anchor), route);
  }
  assert.deepEqual(calls, []);
  t.diagnostic(keys.length + ' pages, ' + checked.size + ' distinct links');
});

test('IAC requests require review and verification before sending, with a mocked bridge', async t => {
  const { window, document, calls } = reader(t, 'membership/');
  const cases = JSON.parse(window.eval('JSON.stringify(Object.keys(library.pages).filter(k => library.pages[k].html.includes("<form") && k !== "service-request"))'));
  for (const key of JSON.parse(window.eval('JSON.stringify(Object.keys(library.questionnaire))')))
    cases.push('service-request/?service=' + key);
  const tick = () => new Promise(resolve => setImmediate(resolve));
  const configs = JSON.parse(window.eval('JSON.stringify(library.questionnaire)'));
  const checks = cases.flatMap(page => {
    const key = page === 'hall-rental' ? 'rent-a-hall' : new URLSearchParams(page.split('?')[1]).get('service');
    // The dedicated estimator requires an actual hall. General service requests also allow undecided visitors.
    const topics = page === 'hall-rental' ? ['Ghadeer Hall (Main)', 'Small Hall'] : configs[key]?.topics || [];
    const kitchenAnswers = key === 'rent-a-hall' ? ['Yes', 'No', 'Not sure'] : [''];
    return (topics.length ? topics : ['']).flatMap(topic => kitchenAnswers.map(kitchen => ({ page, topic, kitchen })));
  });
  for (const { page, topic, kitchen } of checks) {
    calls.length = 0;
    window.route(page, true);
    const form = document.querySelector('form');
    const review = form.querySelector('[data-action=review]');
    assert.equal(form.dataset.mode, 'live', page);
    assert.ok(form.querySelector('[data-go="app-privacy"]'), page);
    assert.equal(form.elements.policyConsent.checked, false);
    assert.equal(form.elements.policyConsent.required, true);
    assert.equal(form.elements.marketingConsent.checked, false);
    const service = new URLSearchParams(page.split('?')[1] || '').get('service');
    if (service) assert.equal(form.elements.service.value, service);
    // Selecting a topic can add a second set of fields and conditional questions.
    for (const el of form.getElementsByTagName('select')) {
      if (el.name === 'topic' && topic) el.value = topic;
      else if (el.name === 'kitchenNeeded' && kitchen) el.value = 'Yes';
      else if (!el.value && !el.disabled) el.selectedIndex = 1;
      el.dispatchEvent(new window.Event('change', { bubbles: true }));
    }
    if (topic) assert.equal(form.elements.topic.value, topic);
    if (kitchen) {
      const { kitchenNeeded, kitchenUse } = form.elements;
      assert.ok(kitchenUse.value && !kitchenUse.disabled, page);
      const extra = form.querySelector('input[name=extra][value=kitchen]');
      if (extra) extra.checked = true;
      kitchenNeeded.value = kitchen;
      kitchenNeeded.dispatchEvent(new window.Event('change', { bubbles: true }));
      assert.equal(kitchenUse.disabled, kitchen !== 'Yes');
      assert.equal(kitchenUse.closest('label').hidden, kitchen !== 'Yes');
      if (extra) assert.equal(extra.checked, kitchen === 'Yes');
      if (kitchen !== 'Yes') assert.equal(kitchenUse.value, '');
    }
    assert.doesNotMatch(form.textContent, /attached below|any attached documents/i);
    for (const el of form.elements) {
      if (!el.required || el.disabled || el.name === 'policyConsent') continue;
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = true;
      else if (!el.value) el.value = ({
        date: '2030-01-10', time: el.name === 'eventEndTime' ? '14:00' : '12:00',
        email: 'test@example.org', tel: '7035550123', number: '20',
      })[el.type] || 'Example request';
    }
    review.click();
    assert.equal(form.querySelector('.verify'), null, page);
    form.elements.policyConsent.checked = true;
    if (form.elements.eventEndTime) {
      form.elements.eventEndTime.value = '11:30';
      review.click();
      assert.equal(form.querySelector('.verify'), null, page);
      form.elements.eventEndTime.value = '14:00';
      if (topic === 'Small Hall') {
        form.elements.attendees.value = '51';
        review.click();
        assert.equal(form.querySelector('.verify'), null, page);
        form.elements.attendees.value = '50';
      }
    }
    review.click();
    const verify = form.querySelector('.verify button');
    assert.ok(verify, page + ' failed review: ' + [...form.querySelectorAll(':invalid')].map(e => e.name));
    assert.equal(calls.length, 0, page);
    verify.click();
    await tick();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].action, 'verify');
    assert.equal(calls[0].payload, undefined);
    const code = form.querySelector('.verify input'), send = form.querySelector('.challenge button');
    send.click();
    assert.equal(calls.length, 1);
    code.value = 'FAKE1';
    send.click();
    await tick();
    assert.equal(calls.length, 2, page);
    assert.equal(calls[1].action, service || page === 'hall-rental' ? 'service' : 'inquiry');
    assert.equal(calls[1].payload.policyConsent, true);
    if (kitchen) assert.equal('kitchenUse' in calls[1].payload.fields, kitchen === 'Yes');
    if (page === 'hall-rental') assert.equal(calls[1].payload.extras.includes('kitchen'), kitchen === 'Yes');
    assert.equal(calls[1].payload.marketingConsent, page === 'newsletter');
    assert.match(form.textContent, /Received by IAC/);
    assert.ok(form.textContent.includes(calls[1].payload.id.slice(0, 8).toUpperCase()));
    if (process.env.IAC_WORKER) await require('./worker-fixture.cjs')(page, calls[1], process.env.IAC_WORKER);
  }
  t.diagnostic(cases.length + ' request paths, ' + checks.length + ' combinations, no real submissions');
  if (process.env.IAC_WORKER) t.diagnostic(checks.length + ' inbox records confirmed in isolated SQLite');
});
