// The donation exercise is exclusive to the Windows preview. No payment is created.
const inquiryTypes = [
  ['service-request', 'Request a service', 'Marriage, funeral, membership and more', 'HeartHandshake'],
  ['hall-rental', 'Reserve a hall', 'See fees and request a date', 'Landmark'],
  ['service-request/?service=religious-question', 'Ask a scholar', 'Send a religious question', 'BookOpen'],
  ['consultation', 'Consultations', 'Choose a scholar or community expert', 'Users'],
  ['staff/#volunteer', 'Volunteer', 'Share how you would like to help', 'Heart'],
  ['newsletter', 'Weekly newsletter', 'Program updates in your inbox', 'Mail'],
  ['contact/#contact-form', 'Contact the Center', 'Visits, questions and feedback', 'SquarePen'],
  ['guide-academy/#inquiry', 'Guide Academy', 'Enrollment and school questions', 'BookOpen'],
  ['workshops/#inquiry', 'Workshops', 'Attendance and speakers', 'CalendarDays'],
  ['job-search/#inquiry', 'Job search', 'Share your field of interest', 'Search'],
  ['business-directory/#inquiry', 'Business directory', 'Ask about a listing', 'Library'],
  ['sponsorship/#inquiry', 'Program sponsorship', 'Discuss supporting a program', 'HeartHandshake'],
];
function formDirectory() {
  return (
    lead('Get in touch', 'Forms & requests') +
    (nativeReader
      ? '<p>Review your details and verify before sending to the Center.</p>'
      : '<p>Preview a form or send a verified request to the Center.</p>') +
    '<div class="form-items">' +
    inquiryTypes
      .map(
        ([key, title, sub, icon]) =>
          '<button class="line" data-go="' +
          key +
          '">' +
          svg(icon) +
          '<span>' +
          title +
          '<small>' +
          sub +
          '</small></span>' +
          svg('ChevronRight', 17) +
          '</button>',
      )
      .join('') +
    '</div>' +
    link('app-privacy', 'How your information is used')
  );
}
function givingPage() {
  return (
    '<section class="gift-head"><img alt="" src="assets/fb-community-celebration.jpg"><div><h1>Support Imam Ali Center</h1></div></section>' +
    '' +
    '<section id="give"><div class="gift-info" role="status">Giving options</div></section>' +
    '<h2>Giving options</h2><p class="note">Ask IAC about a designated or recurring gift, payment options or a tax receipt. An inquiry does not authorize a donation.</p>' +
    '<div class="gift-options">' +
    [
      'General support',
      'Khums',
      'Zakat',
      'Sadaqa',
      'Recurring gifts',
      'PayPal Giving Fund',
      'Zelle or bank transfer',
      'Tax receipt',
    ]
      .map(
        (t, i) =>
          '<button data-go="/contact/?gift=' +
          i +
          '#contact-form">' +
          t +
          svg('ChevronRight', 16) +
          '</button>',
      )
      .join('') +
    '</div>' +
    '<h2>More ways to help</h2>' +
    link('staff/#volunteer', 'Volunteer', 'Users') +
    link('membership', 'Become a member', 'HeartHandshake') +
    link('sponsorship/#inquiry', 'Sponsor a program', 'CalendarDays') +
    link('contact', 'Ask about refunds and cancellations') +
    link('app-privacy', 'App privacy')
  );
}
const questions = [
  'How can I make a general donation to Imam Ali Center?',
  'How can I designate a contribution for Khums?',
  'How can I designate a contribution for Zakat?',
  'How can I designate a contribution for Sadaqa?',
  'Could you share the options for making a recurring gift?',
  'Could you confirm how to give through the PayPal Giving Fund?',
  'Could you explain the Zelle or bank transfer options?',
  'How can I obtain a tax receipt for my donation?',
];
function showGiving() {
  const root = $('#give');
  if (nativeReader) {
    root.innerHTML =
      '<div class="gift-info">' +
      svg('Heart', 24) +
      '<div><strong>Giving inquiries</strong><p>Contact IAC about gift designations or a tax receipt. This version does not collect donations.</p></div></div>';
    return;
  }
  const state = { amount: '50', frequency: 'Once', purpose: 'General support' };
  const options = ['General support', 'Sadaqa', 'Zakat', 'Khums'];
  const detail = {
    'General support': 'Worship, classes, youth programs and care for local families.',
    Sadaqa: 'A voluntary charitable gift. Confirm the intended use with the Center.',
    Zakat: 'Ask the Center about eligibility and designating your contribution.',
    Khums: 'Confirm your designation and religious authorization with the Center.',
  };
  const format = () =>
    Number(state.amount).toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    });
  const demo =
    '<p class="preview-notice">' + svg('Smartphone', 16) + ' Preview only · No money will be charged</p>';
  const row = (label, value) =>
    '<div class="review-row"><span>' + label + '</span><strong>' + esc(value) + '</strong></div>';
  function paint(html, focus = true) {
    root.innerHTML = '<div class="donation" tabindex="-1">' + html + '</div>';
    if (focus) {
      root.firstElementChild.focus({ preventScroll: true });
      root.scrollIntoView({ block: 'start' });
    }
  }
  function entry(focus = true) {
    paint(
      '<div class="frequency">' +
        ['Once', 'Monthly']
          .map(
            (f) =>
              '<button aria-pressed="' +
              (f === state.frequency) +
              '" data-frequency="' +
              f +
              '">' +
              (f === 'Once' ? 'One time' : f) +
              '</button>',
          )
          .join('') +
        '</div>' +
        '<div class="gift-label">Choose an amount <span>USD</span></div><div class="amounts">' +
        [25, 50, 100, 250]
          .map(
            (n) =>
              '<button data-amount="' +
              n +
              '" aria-pressed="' +
              (state.amount === String(n)) +
              '">$' +
              n +
              '</button>',
          )
          .join('') +
        '</div><label class="cash-field"><span>$</span><input type="text" aria-label="Gift amount in dollars" inputmode="decimal" maxlength="10" placeholder="Other amount" value="' +
        esc(state.amount) +
        '"><span class="interval"></span></label>' +
        '<label class="purpose">Give toward<select>' +
        options
          .map((t) => '<option ' + (state.purpose === t ? 'selected' : '') + '>' + t + '</option>')
          .join('') +
        '</select></label>' +
        '<p class="use"></p><div class="gift-error" role="alert"></div>' +
        '<button class="gift-next" id="review-gift">Review gift ' +
        svg('ArrowRight', 19) +
        '</button>' +
        demo,
      focus,
    );
    const input = $('input', root);
    const refresh = () => {
      $('.gift-error', root).textContent = '';
      $('.interval', root).textContent = state.frequency === 'Once' ? 'USD' : 'per month';
      $('.use', root).textContent = detail[state.purpose];
      $$('[data-amount]', root).forEach((b) =>
        b.setAttribute('aria-pressed', String(+b.dataset.amount === Number(state.amount))),
      );
      $$('[data-frequency]', root).forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.frequency === state.frequency)),
      );
    };
    $$('[data-frequency]', root).forEach(
      (b) =>
        (b.onclick = () => {
          state.frequency = b.dataset.frequency;
          refresh();
        }),
    );
    $$('[data-amount]', root).forEach(
      (b) =>
        (b.onclick = () => {
          input.value = state.amount = b.dataset.amount;
          refresh();
        }),
    );
    input.oninput = () => {
      state.amount = input.value;
      refresh();
    };
    input.onfocus = () => input.select();
    $('select', root).onchange = (e) => {
      state.purpose = e.target.value;
      refresh();
    };
    $('#review-gift', root).onclick = () => {
      if (!/^\d{1,6}(?:\.\d{1,2})?$/.test(state.amount) || +state.amount < 1 || +state.amount > 10000) {
        $('.gift-error', root).textContent =
          'Choose an amount from $1 to $10,000 with up to two decimal places.';
        input.focus();
        return;
      }
      review();
    };
    refresh();
  }
  function review() {
    paint(
      '<h2>Review your gift</h2><div class="gift-total">' +
        format() +
        '</div>' +
        row('To', 'Imam Ali Center') +
        row('For', state.purpose) +
        row('Frequency', state.frequency === 'Once' ? 'One time' : 'Monthly') +
        '<p class="use">' +
        detail[state.purpose] +
        '</p><button class="gift-next" id="simulate">' +
        svg('Heart', 19) +
        ' Preview confirmation</button>' +
        demo +
        '<button class="gift-edit" id="revise">Edit gift</button>',
    );
    $('#revise', root).onclick = () => entry();
    $('#simulate', root).onclick = () => {
      paint(
        '<div class="gift-finish"><div class="success-icon">' +
          svg('Check', 32) +
          '</div><h2>Sample confirmation</h2>' +
          '<div class="gift-total">' +
          format() +
          '</div><p>' +
          esc(state.purpose) +
          ' · ' +
          (state.frequency === 'Once' ? 'One time' : 'Monthly') +
          '</p>' +
          '<p class="use">Preview complete. No money was charged.</p><button id="restart" class="gift-next">Try another gift</button></div>',
      );
      $('#restart', root).onclick = () => entry();
    };
  }
  entry(false);
}
function nativeOrWeb() {
  if (nativeReader) return window.webkit?.messageHandlers?.centerForms || null;
  if (!['localhost', '127.0.0.1', 'imamalicenter.org'].includes(location.hostname)) return null;
  return {
    async postMessage({ action, payload }) {
      if (!['verify', 'service', 'inquiry'].includes(action)) throw Error('Action unavailable.');
      let response;
      try {
        response = await fetch('/api/iac/' + action, {
          method: 'POST',
          redirect: 'error',
          cache: 'no-store',
          credentials: 'omit',
          headers: { 'Content-Type': 'application/json', 'X-IAC-Client': 'center-app' },
          body: JSON.stringify(payload || {}),
          signal: AbortSignal.timeout(30000),
        });
      } catch {
        throw Error(
          action === 'verify'
            ? 'Verification needs an internet connection.'
            : 'No confirmation received. Please check with IAC before retrying.',
        );
      }
      const data = await response.json().catch(() => null);
      if (!response.ok || !data || data.error)
        throw Error(data?.error || 'The Center could not confirm this request.');
      return data;
    },
  };
}

function deliveryMode(form) {
  if (nativeReader) {
    form.dataset.mode = 'live';
    return;
  }
  const toolbar = document.createElement('div');
  toolbar.className = 'delivery-options';
  toolbar.innerHTML =
    '<div class="frequency"><button type="button" data-mode="sample">Preview</button><button type="button" data-mode="live">Live form</button></div><p role="status"></p>';
  form.prepend(toolbar);
  function change(mode) {
    if (form.querySelector(':disabled[data-action=review]')) return;
    form.dataset.mode = mode;
    $$('button', toolbar).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    $('p', toolbar).textContent =
      mode === 'sample'
        ? 'Preview only. Use sample details to see the steps. Nothing will be sent.'
        : 'Live delivery to IAC. Review your details and verify before you send.';
    const note = $('.draft-note', form);
    if (note) note.hidden = mode === 'sample';
    const box = $('.review', form);
    if (box) {
      box.hidden = true;
      box.replaceChildren();
    }
    const review = $('[data-action=review]', form);
    review.innerHTML =
      (mode === 'live' ? 'Review request' : 'Preview request') + ' ' + svg('ChevronRight', 17);
  }
  $$('button', toolbar).forEach((b) => (b.onclick = () => change(b.dataset.mode)));
  change('sample');
}
function sampleReview(form, box, summary) {
  box.innerHTML =
    '<span class="kicker">Preview only</span><h3>Review your request</h3><pre>' +
    esc(summary) +
    '</pre><p>This example stays on your device. A live form asks you to verify before sending.</p><button class="primary sample-send" type="button">Preview confirmation ' +
    svg('ArrowRight', 18) +
    '</button><button type="button" class="gift-edit">Edit details</button>';
  const edit = () => {
    box.hidden = true;
    box.replaceChildren();
    form.scrollIntoView({ block: 'start' });
  };
  $('.gift-edit', box).onclick = edit;
  $('.sample-send', box).onclick = () => {
    box.innerHTML =
      '<div class="gift-finish"><div class="success-icon">' +
      svg('Check', 32) +
      '</div><h3>Sample confirmation</h3><p>No message was sent. Choose Live form to send a request to IAC.</p><button type="button" class="gift-edit">Return to form</button></div>';
    $('.gift-edit', box).onclick = edit;
    box.scrollIntoView({ block: 'center' });
  };
  box.scrollIntoView({ block: 'start' });
}
