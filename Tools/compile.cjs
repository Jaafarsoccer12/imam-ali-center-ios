// Build a local content library. Treat the public site as data, never as executable code.
const fs = require('node:fs');
const { load } = require('cheerio');
const icons = require('lucide');
const source = 'build/center/';
const out = 'App/Resources/Content/';
const read = (file) => fs.readFileSync(source + file, 'utf8');
const site = 'https://imamalicenter.org';
const pages = {};
const api = JSON.parse(read('api-content'));
const edition = require('../App/Resources/HomeEdition.json');
const questionnaire = JSON.parse(read('service-form-config.json'));
// The app accepts text requests only. Never offer to attach evidence or IDs.
for (const { questions } of Object.values(questionnaire)) {
  for (const question of questions) {
    if (question.options) question.options = question.options.filter((v) => !/attached below/i.test(v));
    if (question.type === 'file') delete question.help;
  }
}
const clean = (t) => t.replace(/\s+/g, ' ').trim();
const escape = (t) =>
  t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const assets = new Set();
function asset(path) {
  if (!/^\/assets\/[\w-]+\.(jpe?g|webp|png)$/i.test(path) || !fs.existsSync(out + path.slice(1)))
    throw Error('Missing local photo ' + path);
  assets.add(path);
  return path.slice(1);
}
const safeTags = new Set(
  'section div article p em blockquote span strong h1 h2 h3 h4 ul ol li dl small aside label input select option textarea fieldset legend b br figure figcaption form img i'.split(
    ' ',
  ),
);
const allowedAttrs = new Set(
  'lang dir id class type name value required data-inquiry data-public-inquiry maxlength minlength rows min max placeholder multiple checked selected for'.split(
    ' ',
  ),
);
const policyName = /^(privacy-policy|terms|cookie-policy|refund-policy)$/;
function article($, root, key) {
  // These pages have different capabilities in the bundled reader than on the website.
  if (key === 'donate') return ''; // Rendered by givingPage(), with no checkout URLs.
  const matching = (selector, pattern) => root.find(selector).filter((_, el) => pattern.test($(el).text()));
  matching('p', /Choose a video and watch right here/).text('Browse short videos from Imam Ali Center.');
  matching('p', /Watch IAC Shorts on this site/).text('Find IAC Shorts and links to recorded lectures and workshops.');
  matching('p', /mobile app shares event notifications/).text('Contact IAC for congregation or iqamah updates.');
  if (key === 'membership') {
    matching('p', /membership portal is managed/).text('Ask IAC about membership options, fees, benefits and renewals.');
    matching('p', /Square is an external service/).remove();
  }
  if (key === 'mobile-app') {
    root.find('.interior-hero p').text('Browse programs, services, prayer times and community photos here in the app.');
    root.find('a[href*="apps.apple.com"],a[href*="play.google.com"]').remove();
    matching('p', /prayer reminders/i).text('Find the next prayer and the weekly schedule for Springfield. You can add a gathering to your calendar.');
    matching('h3', /prayer reminders/i).text('Prayer times');
  }
  if (key === 'service-request') {
    matching('p', /owner’s admin inbox/).text('The Center can contact you using the details you provide.');
    matching('p', /you may attach/).text('Arrange document delivery directly with the Center. Do not include payment details or private documents.');
  }
  if (key === 'hall-rental') {
    matching('p', /checkout is in progress/).remove();
    matching('p', /review your rental before paying/).text('Choose a hall, estimate the fee and send your request. IAC confirms availability separately.');
    matching('p', /prefer to pay in cash/i).text('Arrange payment directly with IAC after your date is confirmed.');
  }
  root
    .find(
      'script,style,svg,nav,button,iframe,.interior-location,.request-success,.form-feedback,.hall-review,.rental-steps,.service-index,.service-icon,.guide-logo-badge,.education-overlay,.event-list,.filter-pills,.source-note,.prayer-page-section,.calendar-toolbar,.shorts-track,.sr-only:not(label),[hidden],[aria-hidden=true]',
    )
    .remove();
  if (key === 'hijri-calendar') root.find('.page-section').first().remove();
  if (key === 'gallery') root.find('figcaption a').remove();
  if (key === 'prayer-times')
    root
      .find('.interior-hero p')
      .text(
        'Prayer times are calculated on this device for Springfield, Virginia. Times are shown in Eastern time.',
      );
  if (key === 'calendar')
    root
      .find('p')
      .filter((_, p) => /calculation method/i.test($(p).text()))
      .text('Daily prayer times calculated for Springfield, Virginia.');
  if (key === 'hall-rental')
    root
      .find('.request-guidance')
      .find('p')
      .filter((_, p) => /pay securely|payment step/i.test($(p).text()))
      .remove();
  root.find('.interior-hero h1 br, h2 br').replaceWith(' ');
  root.find('form').attr('autocomplete', 'off');
  root.find('form input[type="checkbox"]').removeAttr('checked');
  function render(n) {
    if (n.type === 'text') {
      let text = n.data.replace(/\s+/g, ' ');
      if (key === 'service-request') text = text.replace(' and any attached documents', '');
      if (key === 'rent-a-hall') text = text.replace('review your payment options here', 'arrange payment directly with IAC');
      return escape(text);
    }
    if (n.type !== 'tag') return '';
    // The service records privacy acknowledgement separately from newsletter opt-in.
    // Use the app's actual disclosure, independent of the website's checkout policies.
    if (n.name === 'label' && $(n).hasClass('iac-policy-consent'))
      return '<button type="button" class="ref" data-go="app-privacy">Read the app privacy policy</button>' +
        '<label class="iac-policy-consent"><input type="checkbox" name="policyConsent" required>' +
        '<span>I have read the app privacy policy and agree that IAC may use my information to handle this request.</span></label>';
    const body = n.children.map(render).join('');
    const { name: tag, attribs: a } = n;
    if (tag === 'img')
      return (
        '<img loading="lazy" src="' + asset(a.src) + '" alt="' + escape(a.alt || 'Center photograph') + '">'
      );
    if (tag === 'a') {
      if (!a.href || $(n).find('img').length) return body;
      if (a.href === '/mobile-app/demo/') return '';
      if ($(n).hasClass('education-card-content'))
        return (
          body + '<button type="button" class="ref" data-go="' + escape(a.href) + '">View program</button>'
        );
      const u = new URL(a.href, site + '/' + (key === 'home' ? '' : key + '/'));
      if (/\.ir$/i.test(u.hostname)) throw Error('Disallowed link');
      const local = u.origin === site;
      const label = clean(
        $(n)
          .text()
          .replace(/[→↗←]/g, ' '),
      );
      if (!label) return '';
      const btn = (type, value, title) =>
        '<button type="button" class="ref" data-' +
        type +
        '="' +
        escape(value) +
        '">' +
        escape(title) +
        '</button>';
      if (a.href === '/#contact') return btn('go', '/contact/', 'Contact the Center');
      if (local)
        return btn(
          'go',
          u.pathname + u.search + u.hash,
          label
            .replace(/Watch Shorts on this site|Watch IAC Shorts/, 'Browse IAC Shorts')
            .replace(/Watch IAC recordings/, 'Find IAC recordings')
            .replace(/Fill out the form/i, 'Prepare a request'),
        );
      if (['mailto:', 'sms:', 'tel:'].includes(u.protocol))
        return btn(
          'copy',
          decodeURIComponent(u.pathname),
          'Copy ' +
            (u.protocol === 'mailto:' ? 'email' : 'number') +
            ' · ' +
            decodeURIComponent(u.pathname),
        );
      if (u.hostname === 'maps.google.com')
        return btn('copy', '7900 Backlick Rd, Springfield, VA 22150', 'Copy Center address');
      if (u.protocol !== 'https:') return '';
      if (u.hostname === 'imam-ali-center.square.site') return '';
      return btn(
        'copy',
        u.href,
        'Copy link · ' +
          (label.match(/official website/i)
            ? u.hostname
            : label.replace(/^(open|visit|go to|explore) /i, '')),
      );
    }
    if (!safeTags.has(tag)) return body;
    const attrs = Object.entries(a)
      .filter(([k]) => allowedAttrs.has(k))
      .map(([k, v]) => ' ' + k + '="' + escape(v) + '"')
      .join('');
    return (
      '<' +
      tag +
      attrs +
      (tag === 'form' ? ' autocomplete="off"' : '') +
      '>' +
      (['img', 'input', 'br'].includes(tag) ? '' : body + '</' + tag + '>')
    );
  }
  return root.contents().toArray().map(render).join('').replace(/>\s+</g, '> <').trim();
}
const home = load(read('home.html'));
const meetings = home('.schedule-card')
  .map((i, node) => {
    const get = (sel) => clean(home(node).find(sel).text());
    return {
      day: get('.schedule-day strong'),
      time: get('.schedule-meta strong'),
      name: get('h3'),
      speaker: get('.schedule-info p'),
      type: get('.event-type'),
    };
  })
  .get();
const gallery = [];
for (const file of JSON.parse(read('pages.json')).filter((f) => f !== 'home.html')) {
  const key = file.slice(0, -5);
  if (policyName.test(key)) continue;
  const $ = load(read(file));
  const main = $('main');
  const title = clean(main.find('nav span').last().text()) || clean($('title').text().split('|')[0]);
  const photo = main
    .find('.interior-hero')
    .attr('style')
    ?.match(/url\('([^']+)'\)/)?.[1];
  if (key === 'gallery') {
    main
      .find('figure img')
      .each((i, img) => gallery.push({ src: asset(img.attribs.src), alt: img.attribs.alt }));
    main.find('.gallery-grid').remove();
  }
  if (!title || main.length !== 1) throw Error('Unexpected page ' + key);
  pages[key] = {
    title: key === 'hall-rental' ? 'Hall rental request' : title,
    photo: photo ? asset(photo) : null,
    html: article($, main, key),
  };
}
for (const [key, sel, title] of [
  ['services', '#services', 'Community services'],
  ['education', '#education', 'Education'],
  ['newsletter', '#newsletter', 'Weekly newsletter'],
  ['seasonal', '#special-panel', 'Seasonal programs'],
]) {
  const main = home(sel);
  main.find('.filter-pill').remove();
  pages[key] = { title, html: article(home, main, key) };
}
const slides = edition.slides.map(({ image, title, description, alt, primary, secondary }) => ({
  image: asset(image),
  title,
  description,
  alt,
  primary,
  secondary,
}));
const wisdom = edition.wisdom.map(({ text, label }) => ({ text, label }));
const shorts = api.shorts.filter((id) => /^[\w-]{11}$/.test(id));
const iconMap = {};
for (const name of 'House CalendarDays LayoutGrid MapPin Heart ArrowRight ArrowLeft ChevronLeft ChevronRight ChevronDown ChevronUp X Sun SunMedium Moon Sunrise Sunset CloudSun Clock3 Expand Search Copy Check Phone Mail BookOpen HeartHandshake Users Landmark Play CalendarPlus Images Library Smartphone Tablet Maximize2 Minimize2 Share2 ArrowUpRight Menu SquarePen Sparkles Wifi BatteryFull Signal Map CalendarClock'.split(
  ' ',
)) {
  const icon = icons[name];
  if (!icon) throw Error(name);
  iconMap[name] = icon[2]
    .map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('');
}
const data = { pages, meetings, slides, shorts, wisdom, gallery, questionnaire, iconMap };
const bundle = JSON.stringify(data, null, 2);
if (/\.ir\b|Tehran|Iran|<script|<iframe|javascript:|square\.site|type=\\"file\\"/i.test(bundle))
  throw Error('Unexpected remote or excluded content');
if (!meetings.length || !gallery.length || Object.keys(pages).length < 41)
  throw Error('Incomplete snapshot');
fs.writeFileSync(out + 'library.js', 'const library = ' + bundle + ';\n');
fs.copyFileSync('App/Assets.xcassets/iac-mark.imageset/iac-mark.png', out + 'mark.png');
fs.copyFileSync('Tools/node_modules/lucide/LICENSE', out + 'Lucide-LICENSE.txt');
console.log(
  Object.keys(pages).length +
    ' articles, ' +
    gallery.length +
    ' gallery photos, ' +
    assets.size +
    ' local images, ' +
    shorts.length +
    ' videos, ' +
    meetings.length +
    ' meetings',
);
