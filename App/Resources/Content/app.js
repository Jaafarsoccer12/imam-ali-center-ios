const dayIndex = Math.floor(+today() / dayMs);
const firstSlide =
  (((Math.floor((dayIndex - 20731) / 7) * 5) % library.slides.length) + library.slides.length) %
  library.slides.length;
const covers = Array.from(
  { length: 5 },
  (_, i) => library.slides[(i + firstSlide) % library.slides.length],
);
const saying = library.wisdom[dayIndex % library.wisdom.length];
const address = '7900 Backlick Rd, Springfield, VA 22150',
  email = 'admin@ImamAliCenter.org',
  phone = '(571) 444-3578';
function nextPrayerText() {
  const p = nextPrayer();
  return (
    '<div class="prayer-icon">' +
    svg(p.icon, 26) +
    '</div><div><small>Next prayer</small><strong>' +
    p.name +
    ' <span>' +
    ampm(p.minutes) +
    '</span></strong></div><div class="date">' +
    (+p.day === +today() ? dateText(p.day, { weekday: 'long' }) : 'Tomorrow') +
    '<br>' +
    dateText(p.day, { month: 'short', day: 'numeric' }) +
    '</div>' +
    svg('ChevronRight', 17)
  );
}
function cover() {
  const c = covers[slide],
    title = c.title.replace(/\.$/, '').split('\n');
  return (
    '<button class="picture" data-action="photo" aria-label="Expand photo"><img src="' +
    c.image +
    '" alt="' +
    esc(c.alt) +
    '"><span>' +
    (slide + 1) +
    ' of ' +
    covers.length +
    '</span><i>' +
    svg('Expand', 17) +
    '</i></button>' +
    '<div class="caption"><h1>' +
    esc(title[0]) +
    ' <span>' +
    esc(title[1]) +
    '</span></h1><p>' +
    esc(c.description) +
    '</p><div class="actions"><button class="primary" data-go="' +
    esc(c.primary[1]) +
    '">' +
    esc(c.primary[0]) +
    ' ' +
    svg('ArrowRight', 18) +
    '</button><div>' +
    round('prev-slide', 'ChevronLeft', 'Previous story') +
    round('next-slide', 'ChevronRight', 'Next story') +
    '</div></div></div>'
  );
}
function changeSlide(delta) {
  slide = (slide + delta + covers.length) % covers.length;
  $('#cover').innerHTML = cover();
}
function schedule() {
  return (
    '<div class="schedule">' +
    upcoming()
      .map(
        (m) =>
          '<div class="meeting"><div class="day"><b>' +
          m.day.charAt(0) + m.day.slice(1).toLowerCase() +
          '</b><span>' +
          m.date.getUTCDate() +
          '</span></div><div><strong>' +
          esc(m.name) +
          '</strong><small>' +
          esc(m.speaker) +
          '</small></div><time>' +
          esc(m.time) +
          '</time></div>',
      )
      .join('') +
    '</div>'
  );
}
function homePage() {
  return (
    '<header class="brand"><div class="logo"></div><div>Imam Ali Center<small>Springfield, Virginia</small></div><button data-go="donate">' +
    svg('Heart', 17) +
    'Donate</button></header>' +
    '<button id="next-prayer" data-go="prayer-times">' +
    nextPrayerText() +
    '</button><section id="cover" aria-label="Community stories">' +
    cover() +
    '</section>' +
    '<div class="section-title"><h2>Coming up</h2><button data-go="programs">Full schedule ' +
    svg('ChevronRight', 16) +
    '</button></div>' +
    schedule() +
    link('forms', 'Forms & requests', 'SquarePen') +
    '<h2>At the Center</h2><div class="quick">' +
    [
      ['programs', 'CalendarDays', 'Programs & events'],
      ['consultation', 'Users', 'Speak with a scholar'],
      ['rent-a-hall', 'Landmark', 'Reserve a hall'],
      ['funeral', 'HeartHandshake', 'Funeral guidance'],
    ]
      .map(([key, icon, label]) => '<button data-go="' + key + '">' + svg(icon, 24) + label + '</button>')
      .join('') +
    '</div>' +
    link('services', 'All community services') +
    '<h2>Education</h2><div class="school-strip">' +
    groups[1][2]
      .slice(1)
      .map(
        (k, i) =>
          '<button data-go="' +
          k +
          '"><img loading="lazy" alt="" src="assets/' +
          [
            'guide-academy-banner.jpg',
            'iac-school-students.png',
            'imam-sadiq-seminary.png',
            'iac-quran-circle.jpg',
            'iac-youth-discussion.jpg',
          ][i] +
          '">' +
          esc(titleOf(k)) +
          '</button>',
      )
      .join('') +
    '</div>' +
    link('education', 'All educational partners') +
    '<button class="quote" data-go="wisdom"><span class="kicker">Daily wisdom</span><blockquote>“' +
    esc(saying.text) +
    '”</blockquote>' +
    esc(saying.label) +
    '</button>' +
    '<h2>Stay connected</h2>' +
    links(['gallery', 'watch-listen', 'newsletter', 'about', 'donate', 'visit', 'app-privacy'])
  );
}
function programsPage() {
  return (
    lead('Imam Ali Center', 'Programs') +
    '<p>Gather for prayer, learning, and remembrance in Springfield.</p><div class="segments"><button aria-pressed="true" data-action="weekly">Weekly</button><button aria-pressed="false" data-action="seasonal">Seasonal</button></div><div id="program-list">' +
    weekly() +
    '</div><h2>More at IAC</h2>' +
    links(['live-stream', 'watch-listen', 'sport-activities', 'sponsorship', 'archive', 'gallery'])
  );
}
function weekly() {
  return (
    schedule() +
    '<p class="note">All times are Eastern. Please confirm the schedule before traveling.</p>' +
    link('calendar', 'Program calendar', 'CalendarDays') +
    link('events', 'Gathering details', 'Users') +
    link('visit', 'Plan your visit', 'MapPin')
  );
}
function explorePage() {
  return (
    lead('Imam Ali Center', 'Explore') +
    '<div class="search" role="search">' +
    svg('Search') +
    '<input id="find" aria-label="Search all pages" placeholder="Programs, services, and more" type="search" enterkeyhint="search"><button id="clear-find" type="button" aria-label="Clear search" hidden>×</button></div><div id="results">' +
    results('') +
    '</div>'
  );
}
function results(q) {
  const term = q
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  if (!term)
    return (
      link('forms', 'Forms & requests', 'SquarePen') +
      groups
        .map(
          ([name, icon, keys]) =>
            '<details><summary>' +
            svg(icon, 23) +
            '<span>' +
            name +
            '<small>' +
            keys.slice(1, 3).map(titleOf).map(esc).join(' · ') +
            '</small></span>' +
            svg('ChevronDown', 19) +
            '</summary>' +
            links(keys) +
            '</details>',
        )
        .join('')
    );
  const keys = ['forms', ...groups.flatMap((g) => g[2])];
  const index = (k) =>
    (titleOf(k) + ' ' + k + ' ' + (library.pages[k]?.html || '').replace(/<[^>]*>/g, ' ')).toLowerCase();
  const found = keys
    .filter((k) =>
      term.split(/\s+/).every((word) =>
        index(k)
          .split(/[^\p{L}\p{N}]+/u)
          .some((token) => token.startsWith(word)),
      ),
    )
    .sort(
      (a, b) =>
        Number(titleOf(b).toLowerCase().includes(term)) - Number(titleOf(a).toLowerCase().includes(term)),
    );
  return found.length ? links(found) : '<p>No results. Try “school” or “prayer”.</p>';
}
function visitPage() {
  return (
    lead('Springfield, Virginia', 'Visit the Center') +
    '<p>Come by for prayer, a program, or a conversation.</p><div class="address"><img loading="lazy" src="assets/community-hall.jpg" alt="Inside Imam Ali Center"><h2>7900 Backlick Rd<br>Springfield, VA 22150</h2>' +
    copyButton(address, 'Copy address') +
    '</div>' +
    '<h2>Contact the Center</h2>' +
    [
      [phone, 'Phone', 'Phone'],
      [email, 'Email', 'Mail'],
    ]
      .map(
        ([v, l, i]) =>
          '<button class="line" data-copy="' +
          v +
          '">' +
          svg(i) +
          '<span>' +
          l +
          '<small>' +
          v +
          '</small></span>' +
          svg('Copy', 18) +
          '</button>',
      )
      .join('') +
    '<p class="note">For parking, accessibility, or a program schedule check, please call before your visit.</p>' +
    link('/contact/#contact-form', 'Send an inquiry', 'SquarePen') +
    link('forms', 'All forms & requests', 'SquarePen') +
    links(['newsletter', 'donate', 'programs', 'channels', 'app-privacy']) +
    '<p class="note">Imam Ali Center is a nonprofit charitable organization established by Imam Shirazi World Foundation, a 501(c)(3) organization.</p>'
  );
}
function prayerRows() {
  const next = nextPrayer();
  return prayers(prayerDay)
    .map(
      (p) =>
        '<div class="moment ' +
        (p.name === next.name && +prayerDay === +next.day ? 'next' : '') +
        '">' +
        svg(p.icon) +
        '<span>' +
        p.name +
        '</span><b>' +
        ampm(p.minutes) +
        '</b></div>',
    )
    .join('');
}
function dateBar(key, label) {
  return (
    '<div class="date-bar">' +
    round(key + '-prev', 'ChevronLeft', 'Previous ' + key) +
    '<button data-action="' +
    key +
    '-now" aria-label="Return to today">' +
    esc(label) +
    '</button>' +
    round(key + '-next', 'ChevronRight', 'Next ' + key) +
    '</div>'
  );
}
function timetable() {
  return (
    dateBar(
      'day',
      dateText(prayerDay, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
    ) +
    '<div id="prayers">' +
    prayerRows() +
    '</div><p class="note">Springfield, Virginia · Eastern time. These calculations use fixed coordinates. Confirm congregation times with IAC.</p>'
  );
}
function calendar() {
  const monthStart = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1, 12));
  const end = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0, 12));
  const a = lunar(monthStart),
    b = lunar(end);
  let html =
    dateBar('month', dateText(month, { month: 'long', year: 'numeric' })) +
    '<p class="lunar">' +
    esc(a.month) +
    (a.month === b.month ? '' : ' – ' + esc(b.month)) +
    ' ' +
    b.year +
    ' AH</p><div class="calendar">' +
    Array.from('SMTWTFS')
      .map((ch) => '<b>' + ch + '</b>')
      .join('') +
    '<span></span>'.repeat(monthStart.getUTCDay());
  for (let date = monthStart; date <= end; date = shift(date, 1)) {
    const day = lunar(date);
    html +=
      '<div class="' +
      (+date === +today() ? 'today' : '') +
      '" aria-label="' +
      esc(dateText(date) + ', ' + day.day + ' ' + day.month) +
      '">' +
      date.getUTCDate() +
      '<small>' +
      day.day +
      '</small></div>';
  }
  return (
    html +
    '</div><button class="ref" data-action="month-now">Today in Springfield</button><p class="note">Small numbers show calculated Hijri dates. Follow IAC’s local moon-sighting announcements for observances.</p>'
  );
}
function videos() {
  if (nativeReader)
    return (
      '<div id="video-library"><p class="note">Copy a video link to watch it later. The app does not connect to YouTube.</p>' +
      library.shorts.map((id, i) =>
        copyButton('https://www.youtube.com/shorts/' + id, 'Copy IAC Short ' + (i + 1) + ' link'),
      ).join('') + '</div>'
    );
  return (
    '<div id="video-library"><p class="note">Playing a video connects to YouTube. YouTube receives your network and device information. Playback requires an internet connection.</p><div id="player"></div>' +
    library.shorts
      .map(
        (v, i) =>
          '<button class="line" data-play="' +
          v +
          '">' +
          svg('Play') +
          '<span>Imam Ali Center · Short ' +
          (i + 1) +
          '</span></button>',
      )
      .join('') +
    '</div>'
  );
}
function stopVideo() {
  $('#player')?.replaceChildren();
}
function playVideo(id, b) {
  if (nativeReader || !library.shorts.includes(id)) return;
  const player = $('#player');
  player.innerHTML =
    '<iframe sandbox="allow-scripts allow-same-origin allow-presentation" allow="autoplay; encrypted-media; fullscreen" allowfullscreen title="' +
    esc(b.textContent) +
    '" src="https://www.youtube-nocookie.com/embed/' +
    id +
    '?playsinline=1&amp;autoplay=1&amp;rel=0"></iframe><button class="ref" data-action="stop-video">Close player</button><p class="note">If YouTube blocks this player, you can copy the video address.</p>' +
    copyButton('https://www.youtube.com/shorts/' + id, 'Copy video link');
  player.scrollIntoView({ block: 'start' });
}
function appPrivacy() {
  return (
    lead('Imam Ali Center', 'App privacy') +
    '<p>You can browse without an account. The app does not track you across other companies’ apps or websites, sell your data, or share it with data brokers. It does not request your location, contacts, camera, photo library or microphone.</p>' +
    '<h2>On your device</h2><p>Articles and photos are bundled with the app. Prayer times use fixed Springfield coordinates. The iOS app caches the weekly schedule. Saving an event uses Apple’s calendar editor and shares no calendar entries with IAC.</p>' +
    '<p>Form drafts stay in memory while you navigate. Closing the reader or reloading clears them. Copying text places it on your clipboard.</p>' +
    '<h2>Requests and email</h2><p>Requesting a verification code connects to IAC without sending your draft. Choosing Send to IAC shares your reviewed answers, verification and consent choices with imamalicenter.org. Your name, email and phone number are linked to your request, including any personal, family or religious details you choose to provide. Share someone else’s information only with their permission.</p>' +
    '<p>IAC records the time of consent and your email preference. Cloudflare hosts the forms. Requests reach the Center by email or its restricted inbox so staff can respond and arrange services. If you opt in, IAC also uses your email for news and program updates. You can unsubscribe at any time. The app does not process payments or accept file uploads.</p>' +
    '<p>To limit spam, the service counts requests by hour using a hash of your IP address, kept separately from form answers. Verification codes expire after five minutes.</p>' +
    '<h2>Online features</h2><p>The iOS app requests the public schedule from IAC. Choosing Show map requests a map of the Center from Apple Maps. These connections expose ordinary network information such as your IP address. IAC uses unlinked interaction data for app functionality.</p>' +
    (nativeReader
      ? '<p>Copying a video or website address does not load that service. If you use it elsewhere, the provider’s own privacy policy applies.</p>'
      : '<p>Playing a video in the browser preview connects to YouTube and shares network and device information. The separate Windows dashboard requests Springfield prayer times through its local server.</p>') +
    '<h2>Privacy requests</h2><p>IAC retains correspondence and service records for as long as reasonably needed to handle your request and meet recordkeeping and legal obligations. A parent or guardian should submit inquiries for children. To withdraw consent, unsubscribe, request a copy or correction, or request deletion, contact the Center.</p>' +
    copyButton('iacdmv@gmail.com', 'Copy privacy email · iacdmv@gmail.com') +
    copyButton(phone, 'Copy ' + phone) +
    '<p>' +
    address +
    '</p>'
  );
}
function detailPage(key) {
  if (key === 'forms') return formDirectory();
  if (key === 'donate') return givingPage();
  if (key === 'app-privacy') return appPrivacy();
  if (key === 'channels')
    return (
      lead('Stay connected', 'Social channels') +
      '<p>Copy an official account address without leaving the app.</p>' +
      [
        ['YouTube', 'www.youtube.com/@ImamAliCenterVA'],
        ['Instagram', 'www.instagram.com/imamalicenterva/'],
        ['Facebook', 'facebook.com/imamalicenterva/'],
        ['X', 'twitter.com/imamalicenterva'],
        ['Telegram', 't.me/ImamAliCenterVA'],
        ['WhatsApp', 'chat.whatsapp.com/IoCfRhJE6nJGsMWpXzqhkg'],
      ]
        .map(
          ([label, v]) =>
            '<button class="line" data-copy="https://' +
            v +
            '"><span>' +
            label +
            '<small>' +
            v +
            '</small></span>' +
            svg('Copy', 18) +
            '</button>',
        )
        .join('') +
      link('watch-listen')
    );
  if (key === 'wisdom')
    return (
      lead('Reflections', 'Daily wisdom') +
      library.wisdom
        .map(
          (q) =>
            '<div class="quote"><blockquote>“' + esc(q.text) + '”</blockquote>' + esc(q.label) + '</div>',
        )
        .join('')
    );
  const page = library.pages[key];
  if (!page)
    return lead('Imam Ali Center', 'Explore') + links(['services', 'education', 'events', 'contact']);
  const photo =
    page.photo &&
    ![
      'prayer-times',
      'hijri-calendar',
      'service-request',
      'hall-rental',
      'contact',
      'gallery',
      'watch-listen',
      'calendar',
    ].includes(key)
      ? '<img class="banner" src="' + page.photo + '" alt="">'
      : '';
  const needsHeader = ['seasonal', 'services', 'education', 'newsletter'].includes(key);
  return (
    photo +
    '<div class="article">' +
    (needsHeader ? '<h1>' + esc(titleOf(key)) + '</h1>' : '') +
    page.html +
    '</div>'
  );
}
const transport = nativeOrWeb();
function submissionFields(form) {
  const fields = {},
    data = new FormData(form);
  for (const [k, v] of data) {
    if (
      ['consent', 'policyConsent', 'marketingConsent', 'extra', 'service'].includes(k) ||
      typeof v !== 'string' ||
      !v.trim()
    )
      continue;
    fields[k] = fields[k] ? fields[k] + ', ' + v.trim() : v.trim();
  }
  if (form.dataset.inquiry) fields.Inquiry = form.dataset.inquiry;
  const type = form.dataset.publicInquiry;
  const payload = {
    fields,
    policyConsent: form.elements.policyConsent?.checked === true,
    marketingConsent: form.elements.marketingConsent?.checked === true,
  };
  if (type === 'service' || type === 'hall') {
    payload.service = type === 'hall' ? 'rent-a-hall' : data.get('service');
    payload.consent = form.elements.consent?.checked === true;
    if (type === 'hall') payload.extras = data.getAll('extra');
  } else payload.type = type;
  return payload;
}
function offerDelivery(form, box) {
  const controls = document.createElement('div');
  controls.className = 'verify';
  controls.innerHTML =
    '<p>Complete verification below. Only <strong>Send to IAC</strong> submits this request.</p><button class="ref" type="button">Get verification code</button><div class="challenge" hidden><img alt="Five-character verification code"><label>Verification code<input maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done"></label><small>The code expires after five minutes. Call (571) 444-3578 if you need help.</small><button class="primary" type="button">Send to IAC</button></div><p role="status"></p>';
  box.appendChild(controls);
  const verify = $('button', controls),
    panel = $('.challenge', controls),
    input = $('input', panel),
    send = $('button', panel),
    status = $('[role=status]', controls);
  let challenge;
  function temporaryStatus(text) {
    status.textContent = text;
  }
  verify.onclick = async () => {
    if (!form.reportValidity()) return;
    verify.disabled = true;
    panel.hidden = true;
    temporaryStatus('Loading verification…');
    status.scrollIntoView({ block: 'nearest' });
    try {
      challenge = await transport.postMessage({ action: 'verify' });
      $('img', panel).src = challenge.image;
      panel.hidden = false;
      input.value = '';
      verify.textContent = 'Request a new code';
      temporaryStatus('');
      input.focus();
      panel.scrollIntoView({ block: 'center' });
    } catch (e) {
      temporaryStatus(e.message || 'Could not load verification.');
    } finally {
      verify.disabled = false;
    }
  };
  send.onclick = async () => {
    if (form.dataset.mode !== 'live' || !challenge || send.disabled || box.hidden || !form.reportValidity())
      return;
    if (input.value.trim().length !== 5) {
      temporaryStatus('Enter the five characters shown.');
      input.focus();
      return;
    }
    const payload = submissionFields(form);
    payload.id = form.dataset.requestId ||= crypto.randomUUID();
    payload.captchaId = challenge.id;
    payload.captchaAnswer = input.value.trim();
    const frozen = Array.from(form.elements).filter((el) => !el.disabled);
    frozen.forEach((el) => (el.disabled = true));
    temporaryStatus('Sending to the Center…');
    try {
      const response = await transport.postMessage({
        action: payload.service ? 'service' : 'inquiry',
        payload,
      });
      if (response?.received !== true || typeof response.reference !== 'string' || !response.reference.trim())
        throw Error('No confirmation received. Check with the Center before trying again.');
      form.innerHTML =
        '<p class="draft-note" role="status"><strong>Received by IAC</strong>Reference ' +
        esc(response.reference) + '. For service requests, wait for confirmation of any arrangements.</p>';
      form.scrollIntoView({ block: 'start' });
    } catch (e) {
      frozen.forEach((el) => (el.disabled = false));
      challenge = null;
      panel.hidden = true;
      temporaryStatus(e.message || 'No confirmation received. Please check with IAC.');
    }
  };
}

function updateConditionalFields(form, config) {
  for (const q of config.questions) {
    if (!q.showIf) continue;
    const field = form.elements.namedItem(q.name);
    if (!field) continue;
    const show = form.elements.namedItem(q.showIf.field)?.value === q.showIf.value;
    field.disabled = !show;
    field.closest('label').hidden = !show;
    if (!show) field.value = '';
  }
}

function chooseService(form, params) {
  const select = form.elements.service;
  if (!select) return;
  const area = $('.request-specific', form);
  function refresh() {
    const config = library.questionnaire[select.value];
    area.replaceChildren();
    if (!config) {
      form.elements.message.required = false;
      form.elements.message.closest('label').firstChild.textContent = 'Brief message (optional)';
      return;
    }
    const opts = (values) =>
      '<option value="">Choose an option</option>' +
      values.map((v) => '<option>' + esc(v) + '</option>').join('');
    if (config.topics.length)
      area.innerHTML =
        '<label>Topic *<select name="topic" required>' + opts(config.topics) + '</select></label>';
    const expert = params.get('professional');
    if (['marriage', 'consultation'].includes(select.value))
      area.insertAdjacentHTML(
        'beforeend',
        '<label>Preferred date (optional)<input name="date" type="date"></label>',
      );
    if (['consultation', 'religious-question'].includes(select.value))
      area.insertAdjacentHTML(
        'beforeend',
        '<label>Preferred professional or scholar (optional)<input maxlength="120" name="professional" value="' +
          esc(expert) +
          '"></label>',
      );
    const message = form.elements.message;
    message.required = select.value === 'religious-question';
    message.closest('label').firstChild.textContent = message.required
      ? 'Your question *'
      : 'Brief message (optional)';
    if (select.value === 'rent-a-hall')
      area.insertAdjacentHTML('beforeend', link('hall-rental', 'Detailed hall rental form'));
    const fields = document.createElement('div');
    area.append(fields);
    function questions() {
      if (config.detailTopics && !config.detailTopics.includes(form.elements.topic?.value)) {
        fields.replaceChildren();
        return;
      }
      fields.innerHTML = config.questions
        .map((q) => {
          const name = ' name="' + esc(q.name) + '"' + (q.required ? ' required' : '') +
            ' maxlength="' + Number(q.max || 254) + '"' +
            (q.type === 'number' ? ' min="' + Number(q.min) + '" max="' + Number(q.maxValue) + '"' : '');
          const field =
            q.type === 'select'
              ? '<select' + name + '>' + opts(q.options) + '</select>'
              : q.type === 'textarea'
                ? '<textarea' + name + '></textarea>'
                : q.type === 'file'
                  ? '<small>Arrange document delivery directly with IAC.</small>'
                  : '<input type="' +
                    (['date', 'time', 'tel', 'email', 'number'].includes(q.type) ? q.type : 'text') +
                    '"' +
                    name +
                    '>';
          return (
            (q.section ? '<h3>' + esc(q.section) + '</h3>' : '') +
            '<label>' +
            esc(q.label) +
            (q.required ? ' *' : '') +
            field +
            (q.help && q.type !== 'file' ? '<small>' + esc(q.help) + '</small>' : '') +
            '</label>'
          );
        })
        .join('');
      fields.onchange = () => updateConditionalFields(form, config);
      updateConditionalFields(form, config);
    }
    form.elements.topic?.addEventListener('change', questions);
    questions();
  }
  if (params.has('service')) select.value = params.get('service');
  select.addEventListener('change', refresh);
  refresh();
}
function draft(form, params) {
  form.noValidate = true;
  form.querySelectorAll('input,select,textarea').forEach((el) => {
    if (el.required && el.type === 'text') el.pattern = '.*\\S.*';
  });
  form.addEventListener('submit', (e) => e.preventDefault());
  form.insertAdjacentHTML(
    'afterbegin',
    transport
      ? '<p class="draft-note">Review your details before sending. Do not include payment details or private documents. Only include another person’s details with permission. Arrange document delivery directly with IAC. <button type="button" class="ref" data-go="app-privacy">App privacy</button></p>'
      : '<p class="draft-note"><strong>Local draft</strong> Try the form with sample details. Nothing is sent, reserved, paid, or saved. Avoid private or sensitive information.</p>',
  );
  chooseService(form, params);
  if (current.key === 'hall-rental') {
    const hall = form.elements.topic;
    if (params.has('hall'))
      hall.value = params.get('hall') === 'small' ? 'Small Hall' : 'Ghadeer Hall (Main)';
    function total() {
      updateConditionalFields(form, library.questionnaire['rent-a-hall']);
      const extra = $('input[name=extra][value=kitchen]', form);
      extra.disabled = form.elements.kitchenNeeded.value !== 'Yes';
      extra.closest('label').hidden = extra.disabled;
      if (extra.disabled) extra.checked = false;
      const preview = $('.hall-fee-preview');
      if (!hall.value) {
        preview.textContent = 'Select a hall below to estimate the cost.';
        $('.total', form).textContent = '';
        return;
      }
      const base = hall.value === 'Small Hall' ? 250 : 1250;
      const cost = $$('input[name=extra]:checked:not(:disabled)', form).reduce(
        (n, b) => n + ({ decoration: 150, cleaning: 150, utensils: 100, kitchen: 500 }[b.value] || 0),
        base,
      );
      preview.textContent = 'Estimated rental · $' + cost.toLocaleString('en-US');
      $('.total', form).textContent = preview.textContent;
    }
    form.insertAdjacentHTML('beforeend', '<strong class="total"></strong>');
    form.addEventListener('change', total);
    total();
  }
  form.insertAdjacentHTML(
    'beforeend',
    '<button type="button" class="primary" data-action="review">Review request ' +
      svg('ChevronRight', 17) +
      '</button><div class="review" hidden></div>',
  );
  deliveryMode(form);
  form.addEventListener('input', (e) => {
    if (e.target.closest('.verify')) return;
    const box = $('.review', form);
    if (box) {
      box.hidden = true;
      box.replaceChildren();
    }
    delete form.dataset.requestId;
  });
}
function reviewDraft(form) {
  const { eventFirstDay, eventLastDay, eventStartTime, eventEndTime, attendees, topic } = form.elements;
  if (eventEndTime && !eventEndTime.disabled) {
    const reversed = eventFirstDay.value && eventLastDay.value && (eventLastDay.value < eventFirstDay.value ||
      (eventFirstDay.value === eventLastDay.value && eventStartTime.value && eventEndTime.value &&
        eventEndTime.value <= eventStartTime.value));
    eventEndTime.setCustomValidity(reversed ? 'The event must end after it starts.' : '');
    attendees.setCustomValidity(topic.value === 'Small Hall' && Number(attendees.value) > 50
      ? 'Small Hall seats 50 people. Choose Ghadeer Hall for a larger event.' : '');
  }
  if (form.dataset.mode === 'live' && !form.reportValidity()) return;
  const content = [titleOf(current.key)];
  for (const field of form.elements) {
    if (
      field.disabled ||
      !field.name ||
      !field.value?.trim() ||
      (field.type === 'checkbox' && !field.checked)
    )
      continue;
    const label = field.labels?.[0]?.cloneNode(true);
    if (label) $$('input,select,textarea,button', label).forEach((el) => el.remove());
    const key = label?.textContent.trim().replace(/\s*\*$/, '') || field.name;
    if (field.name === 'policyConsent') {
      content.push('App privacy policy acknowledged');
      continue;
    }
    if (field.name === 'marketingConsent') {
      content.push('Optional program updates requested');
      continue;
    }
    content.push(key + ' — ' + field.value.trim());
  }
  if (content.length === 1 && form.dataset.mode === 'sample')
    content.push('Sample Visitor — I would like more information.');
  if (content.length === 1) {
    notify('Add some details to review your draft');
    return;
  }
  const box = $('.review', form);
  box.hidden = false;
  if (form.dataset.mode === 'sample') {
    sampleReview(form, box, content.join('\n'));
    return;
  }
  box.innerHTML =
    (transport
      ? '<h3>Review your request</h3><p>No message has been sent.</p>'
      : '<h3>Draft only</h3><p>No message has been sent. Contact IAC directly to finish your request.</p>') +
    '<pre>' +
    esc(content.join('\n')) +
    '</pre>';
  if (transport) offerDelivery(form, box);
  else
    box.insertAdjacentHTML(
      'beforeend',
      '<button class="ref" type="button" data-action="copy-draft">Copy draft</button>' +
        copyButton(email, 'Copy Center email') +
        copyButton(phone, 'Copy Center phone'),
    );
  box.scrollIntoView({ block: 'start' });
}
function enhancePage(key, params) {
  if (key === 'donate') {
    showGiving();
    return;
  }
  if (key === 'explore') {
    const input = $('#find');
    const clear = $('#clear-find');
    const showResults = () => {
      $('#results').innerHTML = results(input.value);
      clear.hidden = !input.value;
    };
    input.addEventListener('input', showResults);
    clear.addEventListener('click', () => {
      input.value = '';
      showResults();
      input.focus();
    });
  }
  const root = $('.article');
  if (!root) return;
  const hero = $('.interior-hero', root);
  $$('.eyebrow, .event-type', root).forEach((label) => {
    const value = label.textContent.trim();
    if (value && value === value.toUpperCase()) {
      label.textContent = value.toLowerCase().replace(/^./u, (first) => first.toUpperCase()).replace(/\biac\b/gi, 'IAC').replace(/\bva\b/gi, 'VA').replace(/imam ali center/gi, 'Imam Ali Center');
    }
  });
  const first = $('.page-section', root);
  if (key === 'prayer-times') {
    prayerDay = today();
    hero.insertAdjacentHTML('afterend', '<div id="timetable">' + timetable() + '</div>');
  }
  if (key === 'hijri-calendar' || key === 'calendar') {
    month = today();
    hero.insertAdjacentHTML('afterend', '<div id="month">' + calendar() + '</div>');
  }
  if (key === 'events') $('.page-section-heading', root).insertAdjacentHTML('afterend', schedule());
  if (key === 'gallery') {
    first.insertAdjacentHTML(
      'beforeend',
      '<div class="gallery">' +
        library.gallery
          .map(
            (g, i) =>
              '<button data-photo="' +
              i +
              '"><img loading="lazy" src="' +
              g.src +
              '" alt="' +
              esc(g.alt) +
              '"></button>',
          )
          .join('') +
        '</div>',
    );
    $('.page-section:last-child', root).insertAdjacentHTML(
      'beforeend',
      '<div id="media-track">' + videos() + '</div>',
    );
  }
  if (key === 'watch-listen') first.insertAdjacentHTML('beforeend', videos());
  if (key === 'live-stream')
    first.insertAdjacentHTML('beforeend', link('watch-listen', 'Browse IAC Shorts'));
  if (key === 'contact') {
    if (params.has('gift') && Object.hasOwn(questions, params.get('gift')))
      $('textarea', root).value = questions[params.get('gift')];
    const heading = $('.contact-inquiry h2', root);
    if (heading?.nextElementSibling)
      heading.nextElementSibling.textContent = 'Prepare a message for the Center.';
  }
  $$('form', root).forEach((f) => draft(f, params));
  $$('img', root).forEach((img) => {
    if (img.closest('button')) return;
    const button = document.createElement('button');
    button.className = 'zoom';
    button.type = 'button';
    img.replaceWith(button);
    button.appendChild(img);
    button.onclick = () => showPhoto([{ src: img.src, alt: img.alt }], 0);
  });
}
function action(name, button) {
  switch (name) {
    case 'back':
      back();
      break;
    case 'prev-slide':
      changeSlide(-1);
      break;
    case 'next-slide':
      changeSlide(1);
      break;
    case 'photo':
      showPhoto(covers, slide);
      break;
    case 'close':
      hidePhoto();
      break;
    case 'previous':
      showPhoto(photoSet, photoIndex - 1);
      break;
    case 'next':
      showPhoto(photoSet, photoIndex + 1);
      break;
    case 'stop-video':
      stopVideo();
      break;
    case 'weekly':
    case 'seasonal':
      $$('.segments button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      $('#program-list').innerHTML =
        name === 'weekly'
          ? weekly()
          : links([
              'seasonal',
              'shahadat-wiladat-2026',
              'muharram-2026',
              'ramadan-2026',
              'workshops',
              'hijri-calendar',
            ]);
      break;
    case 'review':
      reviewDraft(button.closest('form'));
      break;
    case 'copy-draft':
      copyText($('pre', button.parentNode).textContent);
      break;
    case 'month-next':
    case 'month-prev':
    case 'month-now':
      month =
        name === 'month-now'
          ? today()
          : new Date(
              Date.UTC(
                month.getUTCFullYear(),
                month.getUTCMonth() + (name === 'month-next' ? 1 : -1),
                1,
                12,
              ),
            );
      $('#month').innerHTML = calendar();
      break;
    case 'day-next':
    case 'day-prev':
    case 'day-now':
      prayerDay = name === 'day-now' ? today() : shift(prayerDay, name === 'day-next' ? 1 : -1);
      $('#timetable').innerHTML = timetable();
      break;
  }
}
init();
