const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const view = $('#view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let me = null;
let cfg = { regions: [], mapsKey: '', timeZone: 'Asia/Riyadh' };

// ---------- plumbing ----------
async function api(method, path, body) {
  const res = await fetch('/api' + path, {
    method,
    headers: method === 'GET' || method === 'DELETE' ? {} : { 'content-type': 'application/json' },
    body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify(body ?? {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'تعذر الاتصال بالخادم');
    err.status = res.status;
    throw err;
  }
  return data;
}

let toastTimer;
function toast(message, isError = false) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.toggle('error', isError);
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 4000);
}

// Runs an action, shows its error as a toast, and keeps the button from double-firing.
async function run(button, fn) {
  if (button) button.disabled = true;
  try {
    await fn();
  } catch (e) {
    toast(e.message, true);
  } finally {
    if (button) button.disabled = false;
  }
}
const onSubmit = (sel, fn) =>
  $(sel).addEventListener('submit', (e) => {
    e.preventDefault();
    run($('button[type=submit]', e.target), () => fn(Object.fromEntries(new FormData(e.target)), e.target));
  });
const onClick = (sel, fn) => $$(sel).forEach((el) => el.addEventListener('click', (e) => run(el, () => fn(el, e))));
const go = (path) => (location.hash === '#' + path ? render() : (location.hash = path));

const LOCALE = 'ar-SA-u-ca-gregory-nu-latn';
const fmt = (iso, opts) => new Intl.DateTimeFormat(LOCALE, { timeZone: cfg.timeZone, ...opts }).format(new Date(iso));
const fmtFull = (iso) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const fmtShort = (iso) => fmt(iso, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const dateTile = (iso) => `<div class="date"><b>${fmt(iso, { day: 'numeric' })}</b><span>${fmt(iso, { weekday: 'long' })}</span></div>`;
// "اليوم", "غدًا", "بعد ٣ أيام": whole days from today in the app's time zone.
const dayNumber = (d) => Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: cfg.timeZone }).format(d)) / 864e5;
function untilLabel(iso) {
  const when = new Date(iso);
  if (when < new Date()) return 'انتهت';
  const n = dayNumber(when) - dayNumber(new Date());
  return n === 0 ? 'اليوم' : n === 1 ? 'غدًا' : n === 2 ? 'بعد يومين' : n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يومًا`;
}
const avatar = (name) => `<span class="avatar c${[...name].reduce((a, c) => a + c.codePointAt(0), 0) % 4}" aria-hidden="true">${esc([...name.trim()][0] || '')}</span>`;
const visTag = (ev) => `<span class="tag ${ev.visibility}">${ev.visibility === 'private' ? 'خاصة' : 'عامة'}</span>`;
// Event times are entered and shown in the app's time zone, wherever the browser is.
function zoneOffsetMs(date, timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - Math.floor(date.getTime() / 1000) * 1000;
}
const toInput = (iso) => {
  const d = new Date(iso);
  return new Date(d.getTime() + zoneOffsetMs(d, cfg.timeZone)).toISOString().slice(0, 16);
};
const fromInput = (value) => {
  const naive = new Date(value + ':00Z');
  return new Date(naive.getTime() - zoneOffsetMs(naive, cfg.timeZone)).toISOString();
};
// ---------- regions: a main region, then its governorate ----------
const mainRegions = () => cfg.regions.filter((r) => !r.parent_id);
const governorates = (mainId) => cfg.regions.filter((r) => r.parent_id === mainId);
const opt = (r, selected) => `<option value="${r.id}" ${r.id === selected ? 'selected' : ''}>${esc(r.name)}</option>`;

// Two linked dropdowns. `mainLabel` / `subLabel` are the texts of the empty choices.
function regionPicker(selectedId, { required = false, mainLabel = 'اختر المنطقة', subLabel = 'اختر المحافظة' } = {}) {
  const current = cfg.regions.find((r) => r.id === selectedId);
  const mainId = current ? current.parent_id || current.id : null;
  return `<div class="region-picker" data-sub="${current?.parent_id ? current.id : ''}" data-sub-label="${esc(subLabel)}">
    <select class="rp-main" aria-label="المنطقة" ${required ? 'required' : ''}><option value="">${esc(mainLabel)}</option>${mainRegions().map((r) => opt(r, mainId)).join('')}</select>
    <select class="rp-sub" aria-label="المحافظة"></select>
  </div>`;
}
function bindRegionPickers(root = view, onChange) {
  $$('.region-picker', root).forEach((box) => {
    const main = $('.rp-main', box);
    const sub = $('.rp-sub', box);
    const fill = (keep) => {
      const list = main.value ? governorates(Number(main.value)) : [];
      sub.innerHTML = `<option value="">${esc(box.dataset.subLabel)}</option>` + list.map((r) => opt(r, keep)).join('');
      sub.disabled = !list.length;
    };
    fill(Number(box.dataset.sub) || null);
    main.addEventListener('change', () => {
      fill(null);
      onChange?.();
    });
    sub.addEventListener('change', () => onChange?.());
  });
}
// The governorate when one is chosen, else the main region, else null.
const regionValue = (box) => Number($('.rp-sub', box).value) || Number($('.rp-main', box).value) || null;
const regionLabel = (id) => {
  const r = cfg.regions.find((x) => x.id === id);
  const parent = r?.parent_id && cfg.regions.find((x) => x.id === r.parent_id);
  return r ? (parent ? `${parent.name}، ${r.name}` : `كل ${r.name}`) : '';
};
const phoneView = (p) => `<span class="ltr">+${esc(p)}</span>`;

async function refreshMe() {
  try {
    me = await api('GET', '/me');
  } catch {
    me = null;
  }
  drawChrome();
}

function drawChrome() {
  $('#who').textContent = me ? me.name : '';
  const nav = $('#nav');
  nav.hidden = !me;
  if (!me) return;
  const here = location.hash.slice(1) || '/';
  const items = [
    ['/', 'المناسبات', here === '/' || here.startsWith('/events'), '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'],
    ['/people', 'الدليل', here === '/people', '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 5.2a3.5 3.5 0 0 1 0 6.6M18.5 14.9c1.7.8 2.7 2.4 3 5.1"/>'],
    ['/notifications', `الإشعارات${me.unread ? ` <span class="badge">${me.unread}</span>` : ''}`, here === '/notifications', '<path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15zM10 21h4"/>'],
    ['/me', 'حسابي', here === '/me', '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>'],
  ];
  if (me.role === 'owner') items.push(['/admin', 'الإدارة', here === '/admin', '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>']);
  nav.innerHTML = items
    .map(([href, label, on, icon]) => `<a href="#${href}" ${on ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span>${label}</span></a>`)
    .join('');
}

// ---------- sign in ----------
const authShell = (inner) => `
  <div class="auth-page">
    <header class="hero">
      <p class="hero-name">دليل عالقة</p>
      <p class="hero-line">أرقام الجماعة ومناسباتهم في مكان واحد.</p>
      <div class="hero-cloth" aria-hidden="true"></div>
    </header>
    <div class="auth-sheet">${inner}</div>
  </div>`;
function loginView() {
  view.innerHTML = authShell(`
    <form id="f" class="auth panel stack">
      <div><h1>تسجيل الدخول</h1><p class="muted">ادخل برقم جوالك المعتمد.</p></div>
      <div class="field"><label for="phone">رقم الجوال</label><input id="phone" name="phone" inputmode="tel" autocomplete="tel" placeholder="05xxxxxxxx" required /></div>
      <div class="field"><label for="pw">كلمة المرور</label><input id="pw" name="password" type="password" autocomplete="current-password" required /></div>
      <button class="btn wide" type="submit">دخول</button>
      <p class="muted">ليس لك حساب؟ <a href="#/register">سجّل رقمك</a>. نسيت كلمة المرور؟ اطلب رابطًا من صاحب التطبيق.</p>
    </form>`);
  onSubmit('#f', async (data) => {
    await api('POST', '/auth/login', data);
    await refreshMe();
    const next = sessionStorage.getItem('after-login') || '/';
    sessionStorage.removeItem('after-login');
    go(next);
  });
}

function registerView() {
  view.innerHTML = authShell(`
    <form id="f" class="auth panel stack">
      <div><h1>تسجيل رقم جديد</h1><p class="muted">بعد التسجيل يعتمد صاحب التطبيق رقمك، ثم ترسل مناسباتك بحرية.</p></div>
      <div class="field"><label for="name">الاسم الكامل</label><input id="name" name="name" autocomplete="name" required maxlength="80" /></div>
      <div class="field"><label for="phone">رقم الجوال</label><input id="phone" name="phone" inputmode="tel" autocomplete="tel" placeholder="05xxxxxxxx" required /></div>
      ${cfg.regions.length ? `<div class="field"><label>المنطقة والمحافظة</label>${regionPicker(null, { required: true })}</div>` : ''}
      <div class="field"><label for="pw">كلمة المرور</label><input id="pw" name="password" type="password" autocomplete="new-password" minlength="6" required /><p class="hint">٦ أحرف على الأقل.</p></div>
      <button class="btn wide" type="submit">سجّل</button>
      <p class="muted">لك حساب؟ <a href="#/login">ادخل من هنا</a>.</p>
    </form>`);
  bindRegionPickers();
  onSubmit('#f', async (data, form) => {
    const box = $('.region-picker', form);
    const out = await api('POST', '/auth/register', { ...data, region_id: box ? regionValue(box) : null });
    if (out.status === 'active') {
      await refreshMe();
      toast('أنت صاحب التطبيق. من هنا تعتمد الطلبات وتدير المناطق');
      return go('/admin');
    }
    view.innerHTML = authShell(`<div class="auth panel stack"><h1>وصل طلبك</h1><p>رقمك بانتظار اعتماد صاحب التطبيق. بعد الاعتماد ادخل برقمك وكلمة المرور.</p><a class="btn ghost" href="#/login">صفحة الدخول</a></div>`);
  });
}

function resetView(token) {
  view.innerHTML = authShell(`
    <form id="f" class="auth panel stack">
      <div><h1>اختر كلمة مرور</h1><p class="muted">هذا الرابط يعمل مرة واحدة.</p></div>
      <div class="field"><label for="pw">كلمة المرور الجديدة</label><input id="pw" name="password" type="password" autocomplete="new-password" minlength="6" required /></div>
      <button class="btn wide" type="submit">احفظ كلمة المرور</button>
    </form>`);
  onSubmit('#f', async (data) => {
    await api('POST', '/auth/reset', { token, password: data.password });
    toast('حُفظت كلمة المرور. ادخل الآن');
    go('/login');
  });
}

// ---------- events ----------
function eventRow(ev, lead = false) {
  const past = new Date(ev.starts_at) < new Date();
  const from = ev.mine ? 'مناسبتك' : 'من ' + esc(ev.creator_name);
  if (lead)
    return `
    <a class="invite ${ev.visibility}" href="#/events/${ev.id}">
      <div class="invite-body">
        <p class="row">${visTag(ev)}<span class="until">${untilLabel(ev.starts_at)}</span></p>
        <h3>${esc(ev.title)}</h3>
        <p class="invite-when">${fmtFull(ev.starts_at)}</p>
        <p class="invite-meta">${ev.place_name ? esc(ev.place_name) + '، ' : ''}${from}</p>
      </div>
    </a>`;
  return `
    <a class="event ${ev.visibility} ${past ? 'past' : ''}" href="#/events/${ev.id}">
      ${dateTile(ev.starts_at)}
      <div class="event-body">
        <h3>${esc(ev.title)}</h3>
        <p class="muted">${fmt(ev.starts_at, { hour: 'numeric', minute: '2-digit' })}${ev.place_name ? '، ' + esc(ev.place_name) : ''}</p>
        <p class="row">${visTag(ev)}<span class="muted">${from}</span>${past ? '' : `<span class="until">${untilLabel(ev.starts_at)}</span>`}</p>
      </div>
    </a>`;
}

async function eventsView() {
  const events = await api('GET', '/events');
  const now = new Date();
  const sets = {
    upcoming: events.filter((e) => new Date(e.starts_at) >= now),
    mine: events.filter((e) => e.mine),
    past: events.filter((e) => new Date(e.starts_at) < now).reverse(),
  };
  const empty = {
    upcoming: 'لا توجد مناسبات قادمة. أضف مناسبتك وأرسلها لمن تريد.',
    mine: 'لم ترسل أي مناسبة بعد.',
    past: 'لا توجد مناسبات سابقة.',
  };
  view.innerHTML = `
    <div class="stack">
      <p class="greet">حيّاك الله، ${esc(me.name)}</p>
      <div class="row spread"><h1>المناسبات</h1><a class="btn" href="#/events/new">مناسبة جديدة</a></div>
      <div class="chips seg" role="radiogroup" aria-label="عرض">
        <label class="chip"><input type="radio" name="tab" value="upcoming" checked />القادمة</label>
        <label class="chip"><input type="radio" name="tab" value="mine" />مناسباتي</label>
        <label class="chip"><input type="radio" name="tab" value="past" />السابقة</label>
      </div>
      <div id="rows"></div>
    </div>`;
  // The nearest event leads; the rest run as a timeline under month headings.
  const draw = (tab) => {
    const list = sets[tab];
    if (!list.length) return ($('#rows').innerHTML = `<p class="empty">${empty[tab]}</p>`);
    let month = '';
    $('#rows').innerHTML = list
      .map((e, i) => {
        if (tab === 'upcoming' && i === 0) return eventRow(e, true);
        const m = fmt(e.starts_at, { month: 'long', year: 'numeric' });
        const head = m === month ? '' : `<h2 class="month">${m}</h2>`;
        month = m;
        return head + eventRow(e);
      })
      .join('');
  };
  $$('input[name=tab]').forEach((el) => el.addEventListener('change', () => draw(el.value)));
  draw('upcoming');
}

const mapEmbed = (lat, lng) =>
  `<iframe class="map" title="موقع المناسبة على الخريطة" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${lat},${lng}&z=15&hl=ar&output=embed"></iframe>`;

function reminderLabel(r) {
  const offsets = { 60: 'قبل ساعة', 1440: 'قبل يوم', 10080: 'قبل أسبوع' };
  return `${offsets[r.offset_minutes] || 'وقت محدد'} (${fmtShort(r.at)})${r.fired_at ? '، أُرسل' : ''}`;
}

async function eventView(id) {
  const ev = await api('GET', `/events/${id}`);
  view.innerHTML = `
    <article class="stack">
      <header class="invite ${ev.visibility}">
        <div class="invite-body">
          <p class="row">${visTag(ev)}<span class="until">${untilLabel(ev.starts_at)}</span></p>
          <h1>${esc(ev.title)}</h1>
          <p class="invite-when">${fmtFull(ev.starts_at)}</p>
          <p class="invite-meta">${ev.place_name ? esc(ev.place_name) + '، ' : ''}الداعي: ${esc(ev.creator_name)}</p>
        </div>
      </header>
      ${ev.description ? `<p class="pre panel">${esc(ev.description)}</p>` : ''}
      ${attachmentView(ev)}
      ${ev.lat != null ? mapEmbed(ev.lat, ev.lng) : ''}
      ${ev.map_link ? `<a class="btn ghost wide" target="_blank" rel="noopener" href="${esc(ev.map_link)}">افتح الموقع في خرائط Google</a>` : ''}
      ${
        ev.mine
          ? `<section class="panel stack">
              <h2>الإرسال</h2>
              <p class="muted">${ev.visibility === 'private' ? `أُرسلت إلى ${ev.recipients.length} داخل التطبيق: ${ev.recipients.map((r) => esc(r.name)).join('، ')}` : 'أُرسلت إلى جميع الأعضاء داخل التطبيق.'}</p>
              <a class="btn wa wide" href="#/events/${ev.id}/send">أرسل على الواتساب</a>
              <button class="btn ghost wide" id="resend">أعد الإرسال الآن</button>
              <p class="hint">إعادة الإرسال ترسل إشعارًا جديدًا داخل التطبيق وتفتح قائمة الواتساب من أولها.</p>
              <h2>التذكيرات المجدولة</h2>
              ${ev.reminders.length ? `<ul>${ev.reminders.map((r) => `<li>${reminderLabel(r)}</li>`).join('')}</ul>` : '<p class="muted">لا توجد تذكيرات. أضفها من "عدّل المناسبة".</p>'}
            </section>`
          : ''
      }
      <div class="row">
        ${ev.mine ? `<a class="btn ghost" href="#/events/${ev.id}/edit">عدّل المناسبة</a>` : ''}
        ${ev.can_delete ? `<button class="btn danger" id="del">احذف المناسبة</button>` : ''}
      </div>
    </article>`;
  onClick('#resend', async () => {
    await api('POST', `/events/${id}/resend`);
    toast('أُعيد الإرسال داخل التطبيق. أكمل على الواتساب');
    go(`/events/${id}/send`);
  });
  onClick('#del', async () => {
    if (!confirm('حذف المناسبة؟ سيصل المدعوين إشعار بإلغائها.')) return;
    await api('DELETE', `/events/${id}`);
    toast('حُذفت المناسبة');
    go('/');
  });
}

// ---------- location picker ----------
export function parseLocation(text) {
  const t = text.trim();
  const patterns = [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /@(-?\d+\.\d+),(-?\d+\.\d+)/, /[?&](?:q|ll|query|destination)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i, /^(-?\d{1,2}\.\d+)\s*[,،\s]\s*(-?\d{1,3}\.\d+)$/];
  for (const re of patterns) {
    const m = t.match(re);
    if (m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180) return { lat: +m[1], lng: +m[2], map_url: '' };
  }
  if (/^https:\/\/\S+$/i.test(t)) return { lat: null, lng: null, map_url: t };
  return null;
}

let mapsLoading;
function loadMaps() {
  mapsLoading ??= new Promise((resolve, reject) => {
    window.__mapsReady = resolve;
    window.gm_authFailure = () => reject(new Error('مفتاح خرائط Google غير صالح'));
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(cfg.mapsKey)}&language=ar&region=SA&libraries=places&loading=async&callback=__mapsReady`;
    s.onerror = () => reject(new Error('تعذر تحميل خرائط Google'));
    document.head.append(s);
  });
  return mapsLoading;
}

// `loc` is {lat, lng, map_url}; the picker edits it in place.
function mountPicker(box, loc, placeInput) {
  box.innerHTML = `
    <div class="stack">
      <div id="gmap-search"></div>
      <div id="gmap" class="map" hidden></div>
      <div id="loc-preview"></div>
      <div class="row">
        <button type="button" class="btn ghost small" id="here">استخدم موقعي الحالي</button>
        <button type="button" class="btn ghost small" id="clear-loc">أزل الموقع</button>
      </div>
      <div class="field"><label for="paste">أو الصق رابط الموقع من خرائط Google</label><input id="paste" inputmode="url" placeholder="https://maps.app.goo.gl/..." /><p class="hint">في خرائط Google: مشاركة ← نسخ الرابط. تُقبل الإحداثيات أيضًا، مثل 24.7136, 46.6753</p></div>
    </div>`;
  let map, marker;
  const set = (next) => {
    Object.assign(loc, next);
    const has = loc.lat != null;
    if (map) {
      marker.setPosition(has ? { lat: loc.lat, lng: loc.lng } : null);
      if (has) map.panTo({ lat: loc.lat, lng: loc.lng });
    }
    $('#loc-preview', box).innerHTML = has
      ? `<p class="muted">الموقع المحدد: <span class="ltr">${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}</span></p>${map ? '' : mapEmbed(loc.lat, loc.lng)}`
      : loc.map_url
        ? `<p class="muted">سيُرسل هذا الرابط مع الدعوة: <span class="ltr">${esc(loc.map_url)}</span></p>`
        : `<p class="muted">لم يُحدد موقع بعد.</p>`;
  };
  set({});

  $('#paste', box).addEventListener('change', (e) => {
    if (!e.target.value.trim()) return;
    const parsed = parseLocation(e.target.value);
    if (!parsed) return toast('لم أتعرف على الرابط. الصق رابطًا يبدأ بـ https:// أو إحداثيات', true);
    set(parsed);
  });
  $('#clear-loc', box).addEventListener('click', () => set({ lat: null, lng: null, map_url: '' }));
  $('#here', box).addEventListener('click', () => {
    if (!navigator.geolocation) return toast('المتصفح لا يدعم تحديد الموقع', true);
    navigator.geolocation.getCurrentPosition(
      (pos) => set({ lat: pos.coords.latitude, lng: pos.coords.longitude, map_url: '' }),
      () => toast('لم يُسمح بتحديد الموقع. الصق رابط الموقع بدلًا منه', true),
    );
  });

  if (!cfg.mapsKey) return;
  loadMaps()
    .then(async () => {
      const el = $('#gmap', box);
      if (!el) return;
      el.hidden = false;
      const start = loc.lat != null ? { lat: loc.lat, lng: loc.lng } : { lat: 24.7136, lng: 46.6753 };
      map = new google.maps.Map(el, { center: start, zoom: loc.lat != null ? 15 : 6, streetViewControl: false, mapTypeControl: false });
      marker = new google.maps.Marker({ map, position: loc.lat != null ? start : null });
      map.addListener('click', (e) => set({ lat: e.latLng.lat(), lng: e.latLng.lng(), map_url: '' }));
      set({});
      try {
        const search = new google.maps.places.PlaceAutocompleteElement();
        $('#gmap-search', box).append(search);
        search.addEventListener('gmp-select', async ({ placePrediction }) => {
          const place = placePrediction.toPlace();
          await place.fetchFields({ fields: ['location', 'displayName'] });
          set({ lat: place.location.lat(), lng: place.location.lng(), map_url: '' });
          map.setZoom(16);
          if (placeInput && !placeInput.value) placeInput.value = place.displayName || '';
        });
      } catch {
        /* the map still works by tapping when place search is unavailable */
      }
    })
    .catch((e) => toast(e.message, true));
}

async function uploadFile(eventId, file) {
  const res = await fetch(`/api/events/${eventId}/attachment`, {
    method: 'PUT',
    headers: { 'content-type': file.type || 'application/octet-stream', 'x-filename': encodeURIComponent(file.name) },
    body: file,
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'تعذر رفع الملف');
}

function attachmentView(ev) {
  if (!ev.attachment) return '';
  const url = `/api/events/${ev.id}/attachment`;
  return ev.attachment.mime === 'application/pdf'
    ? `<a class="btn ghost wide" target="_blank" rel="noopener" href="${url}">افتح المرفق: ${esc(ev.attachment.name)}</a>`
    : `<a class="attachment" target="_blank" rel="noopener" href="${url}"><img src="${url}" alt="مرفق المناسبة: ${esc(ev.attachment.name)}" /></a>`;
}

// ---------- event form ----------
async function eventFormView(id) {
  const [ev, people] = await Promise.all([id ? api('GET', `/events/${id}`) : null, api('GET', '/people')]);
  if (ev && !ev.mine) return go(`/events/${id}`);
  const others = people.filter((p) => p.id !== me.id);
  const chosen = new Set(ev?.recipients?.map((r) => r.id) || []);
  const loc = { lat: ev?.lat ?? null, lng: ev?.lng ?? null, map_url: ev?.map_url || '' };
  const offsets = new Set((ev?.reminders || []).map((r) => r.offset_minutes).filter(Boolean));
  const custom = (ev?.reminders || []).find((r) => !r.offset_minutes);
  const isPrivate = ev ? ev.visibility === 'private' : true;

  view.innerHTML = `
    <form id="f" class="stack">
      <h1>${ev ? 'تعديل المناسبة' : 'مناسبة جديدة'}</h1>
      <section class="panel">
        <div class="field"><label for="title">عنوان المناسبة</label><input id="title" name="title" required maxlength="120" value="${esc(ev?.title)}" placeholder="مثال: زواج فلان بن فلان" /></div>
        <div class="field"><label for="desc">التفاصيل</label><textarea id="desc" name="description" maxlength="2000">${esc(ev?.description)}</textarea></div>
        <div class="field"><label for="file">مرفق: صورة أو ملف PDF</label>
          ${ev?.attachment ? `<p class="row attached"><a href="/api/events/${ev.id}/attachment" target="_blank" rel="noopener">${esc(ev.attachment.name)}</a><label class="row" style="margin:0"><input type="checkbox" id="drop-file" />احذف المرفق</label></p>` : ''}
          <input id="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" />
          <p class="hint">اكتب التفاصيل، أو أرفق بطاقة الدعوة بدلها، أو الاثنين معًا. الحد الأقصى 5 ميجابايت. يُرسل مع دعوة الواتساب رابط يفتح المرفق لكل من يصله.${ev?.attachment ? ' اختيار ملف جديد يستبدل المرفق الحالي.' : ''}</p></div>
        <div class="field"><label for="when">التاريخ والوقت</label><input id="when" name="starts_at" type="datetime-local" required value="${ev ? toInput(ev.starts_at) : ''}" /></div>
      </section>
      <section class="panel">
        <h2>المكان</h2>
        <div class="field"><label for="place">اسم المكان</label><input id="place" name="place_name" maxlength="200" value="${esc(ev?.place_name)}" placeholder="مثال: قاعة الأفراح، حي ..." /></div>
        <div class="field" id="picker"></div>
      </section>
      <section class="panel stack">
        <h2>لمن تُرسل؟</h2>
        ${
          ev
            ? `<p class="muted">${isPrivate ? 'مناسبة خاصة. عدّل المستلمين من القائمة.' : 'مناسبة عامة يراها جميع الأعضاء.'}</p>`
            : `<div class="choice">
                <label><input type="radio" name="visibility" value="private" checked /><span><strong>خاصة</strong><span class="muted">يراها من تختارهم فقط</span></span></label>
                <label><input type="radio" name="visibility" value="public" /><span><strong>عامة</strong><span class="muted">يراها جميع الأعضاء</span></span></label>
              </div>`
        }
        <div id="recipients" class="stack" ${isPrivate ? '' : 'hidden'}>
          ${
            cfg.regions.length
              ? `<div><label>منطقة أو محافظة كاملة</label>
                  <div class="row">${regionPicker(null, { subLabel: 'كل المحافظات' })}<button type="button" class="btn ghost small" id="add-region-target">أضف</button></div>
                  <div class="chips" id="region-targets" style="margin-top:.5rem"></div>
                  <p class="hint">تُرسل لكل الأعضاء الحاليين في المنطقة أو المحافظة المختارة.</p></div>`
              : ''
          }
          <div><label for="q">أشخاص بعينهم <span id="count" class="muted"></span></label>
            <input id="q" type="search" placeholder="ابحث بالاسم" />
            <div class="pick" id="pick" style="margin-top:.5rem"></div>
          </div>
        </div>
      </section>
      <section class="panel stack">
        <h2>التذكير</h2>
        <div class="chips">
          ${[[10080, 'قبل أسبوع'], [1440, 'قبل يوم'], [60, 'قبل ساعة']].map(([m, l]) => `<label class="chip"><input type="checkbox" name="offset" value="${m}" ${offsets.has(m) ? 'checked' : ''} />${l}</label>`).join('')}
        </div>
        <div class="field"><label for="custom">أو في وقت تحدده</label><input id="custom" name="custom" type="datetime-local" value="${custom ? toInput(custom.at) : ''}" /></div>
        <p class="hint">عند موعد التذكير يصل إشعار للمدعوين داخل التطبيق، ويصلك تنبيه لتعيد الإرسال على الواتساب.</p>
      </section>
      <button class="btn wide" type="submit">${ev ? 'احفظ التعديلات' : 'أرسل المناسبة'}</button>
    </form>`;

  mountPicker($('#picker'), loc, $('#place'));

  const drawPeople = () => {
    const q = $('#q').value.trim();
    const list = others.filter((p) => !q || p.name.includes(q));
    $('#pick').innerHTML = list.length
      ? list.map((p) => `<label><input type="checkbox" value="${p.id}" ${chosen.has(p.id) ? 'checked' : ''} /><span>${esc(p.name)}</span><span class="muted">${esc(p.region_name || '')}</span></label>`).join('')
      : `<p class="muted" style="padding:.75rem">لا يوجد أحد بهذا الاسم.</p>`;
    $('#count').textContent = chosen.size ? `(اخترت ${chosen.size})` : '';
  };
  $('#q').addEventListener('input', drawPeople);
  $('#pick').addEventListener('change', (e) => {
    const pid = Number(e.target.value);
    e.target.checked ? chosen.add(pid) : chosen.delete(pid);
    $('#count').textContent = chosen.size ? `(اخترت ${chosen.size})` : '';
  });
  drawPeople();

  const regionTargets = new Set();
  const drawTargets = () => {
    $('#region-targets').innerHTML = [...regionTargets]
      .map((rid) => `<button type="button" class="chip on" data-id="${rid}" aria-label="أزل ${esc(regionLabel(rid))}">${esc(regionLabel(rid))} ✕</button>`)
      .join('');
    $$('#region-targets .chip').forEach((el) => el.addEventListener('click', () => (regionTargets.delete(Number(el.dataset.id)), drawTargets())));
  };
  bindRegionPickers($('#recipients'));
  $('#add-region-target')?.addEventListener('click', () => {
    const rid = regionValue($('#recipients .region-picker'));
    if (!rid) return toast('اختر المنطقة أولًا', true);
    regionTargets.add(rid);
    drawTargets();
  });
  $$('input[name=visibility]').forEach((el) => el.addEventListener('change', () => ($('#recipients').hidden = el.value !== 'private')));

  onSubmit('#f', async (data, form) => {
    const file = $('#file').files[0];
    if (file && file.size > 5 * 1024 * 1024) throw new Error('الملف أكبر من 5 ميجابايت');
    const reminders = $$('input[name=offset]:checked', form).map((el) => ({ offset_minutes: Number(el.value) }));
    if (data.custom) reminders.push({ at: fromInput(data.custom) });
    const body = {
      title: data.title,
      description: data.description,
      starts_at: fromInput(data.starts_at),
      place_name: data.place_name,
      lat: loc.lat,
      lng: loc.lng,
      map_url: loc.map_url,
      reminders,
    };
    const priv = ev ? isPrivate : data.visibility === 'private';
    if (priv) {
      body.person_ids = [...chosen];
      body.region_ids = [...regionTargets];
    }
    if (!ev) body.visibility = data.visibility;
    const saved = ev ? await api('PATCH', `/events/${id}`, body) : await api('POST', '/events', body);
    try {
      if (file) await uploadFile(saved.id, file);
      else if ($('#drop-file')?.checked) await api('DELETE', `/events/${saved.id}/attachment`);
    } catch (e) {
      // the event itself is saved; only the file needs another try
      toast(`حُفظت المناسبة، لكن المرفق لم يُرفع: ${e.message}`, true);
      return go(`/events/${saved.id}/edit`);
    }
    if (ev) {
      toast('حُفظت التعديلات');
      return go(`/events/${saved.id}`);
    }
    toast('أُرسلت داخل التطبيق. أكمل الإرسال على الواتساب');
    go(`/events/${saved.id}/send`);
  });
}

// ---------- WhatsApp send list ----------
async function sendView(id, kind = 'invite') {
  const [ev, list] = await Promise.all([api('GET', `/events/${id}`), api('GET', `/events/${id}/send-list?kind=${kind}`)]);
  const done = list.recipients.filter((r) => r.sent_at).length;
  view.innerHTML = `
    <div class="stack">
      <div><h1>الإرسال على الواتساب</h1><p class="muted"><a href="#/events/${id}">${esc(ev.title)}</a></p></div>
      <div class="chips seg" role="radiogroup" aria-label="نص الرسالة">
        <label class="chip"><input type="radio" name="kind" value="invite" ${kind === 'invite' ? 'checked' : ''} />نص الدعوة</label>
        <label class="chip"><input type="radio" name="kind" value="reminder" ${kind === 'reminder' ? 'checked' : ''} />نص التذكير</label>
      </div>
      <section class="panel stack">
        <p class="pre">${esc(list.text)}</p>
        <div class="row">
          <a class="btn wa" target="_blank" rel="noopener" href="${esc(list.share_url)}">شارك في مجموعة أو محادثة</a>
          <button class="btn ghost" id="copy">انسخ النص</button>
          ${ev.attachment ? `<button class="btn ghost" id="share-file" hidden>شارك المرفق</button>` : ''}
        </div>
        ${ev.attachment ? `<p class="hint">في الرسالة رابط يفتح المرفق مباشرة لكل من تصله، ولو لم يكن له حساب. لإرسال الملف نفسه داخل المحادثة استخدم "شارك المرفق".</p>` : ''}
      </section>
      <div class="row spread"><h2>المستلمون</h2><span class="muted" id="progress">أُرسل إلى ${done} من ${list.recipients.length}</span></div>
      ${
        list.recipients.length
          ? `<div class="list">${list.recipients
              .map(
                (r) => `
              <div class="item ${r.sent_at ? 'done' : ''}" data-id="${r.person_id}">
                <div><div class="name">${esc(r.name)}</div><div class="muted">${esc(r.region_name || '')} ${phoneView(r.phone)}</div></div>
                <div class="row">
                  <label class="row" style="margin:0;font-weight:400"><input type="checkbox" class="mark" ${r.sent_at ? 'checked' : ''} aria-label="تم الإرسال إلى ${esc(r.name)}" />تم</label>
                  <a class="btn wa small send" target="_blank" rel="noopener" href="${esc(r.wa_url)}">واتساب</a>
                </div>
              </div>`,
              )
              .join('')}</div>`
          : `<p class="empty">لا يوجد مستلمون بأرقام معتمدة.</p>`
      }
      <p class="hint">كل زر يفتح محادثة الشخص في الواتساب والرسالة جاهزة. اضغط إرسال هناك ثم ارجع للتالي.</p>
    </div>`;
  $$('input[name=kind]').forEach((el) => el.addEventListener('change', () => sendView(id, el.value).catch((e) => toast(e.message, true))));
  // The phone's share sheet can hand the file itself to WhatsApp. It is fetched up front so the tap can share at once.
  if (ev.attachment && navigator.canShare) {
    fetch(`/api/events/${id}/attachment`)
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        const btn = $('#share-file');
        if (!blob || !btn) return;
        const file = new File([blob], ev.attachment.name, { type: ev.attachment.mime });
        if (!navigator.canShare({ files: [file] })) return;
        btn.hidden = false;
        btn.addEventListener('click', () => navigator.share({ files: [file], text: list.text }).catch(() => {}));
      })
      .catch(() => {});
  }
  onClick('#copy', async () => {
    await navigator.clipboard.writeText(list.text);
    toast('نُسخ النص');
  });
  const mark = async (item, sent) => {
    await api('POST', `/events/${id}/send-list/${item.dataset.id}`, { sent });
    item.classList.toggle('done', sent);
    $('.mark', item).checked = sent;
    $('#progress').textContent = `أُرسل إلى ${$$('.item.done').length} من ${list.recipients.length}`;
  };
  $$('.send').forEach((a) => a.addEventListener('click', () => mark(a.closest('.item'), true).catch((e) => toast(e.message, true))));
  $$('.mark').forEach((box) => box.addEventListener('change', () => mark(box.closest('.item'), box.checked).catch((e) => toast(e.message, true))));
}

// ---------- directory ----------
async function peopleView() {
  const people = await api('GET', '/people');
  view.innerHTML = `
    <div class="stack">
      <h1>دليل الأرقام</h1>
      <div class="row">
        <input id="q" type="search" placeholder="ابحث بالاسم أو الرقم" aria-label="بحث" />
      </div>
      ${regionPicker(null, { mainLabel: 'كل المناطق', subLabel: 'كل المحافظات' })}
      <div id="rows"></div>
    </div>`;
  const draw = () => {
    const q = $('#q').value.trim();
    const box = $('.region-picker');
    const mainId = Number($('.rp-main', box).value) || null;
    const subId = Number($('.rp-sub', box).value) || null;
    const digits = q.replace(/\D/g, '').replace(/^0/, '');
    const list = people.filter((p) => (subId ? p.region_id === subId : !mainId || p.main_region_id === mainId) && (!q || p.name.includes(q) || (digits && p.phones.some((ph) => ph.includes(digits)))));
    $('#rows').innerHTML = list.length
      ? `<p class="muted">${list.length} شخص</p><div class="list">${list
          .map(
            (p) => `
          <div class="item">
            <div class="person">${avatar(p.name)}<div><div class="name">${esc(p.name)}${p.role === 'owner' ? ' <span class="tag">صاحب التطبيق</span>' : ''}</div>
              <div class="muted">${esc(p.region_name || 'بدون منطقة')}</div>
              <div>${p.phones.map((ph) => `<a href="tel:+${esc(ph)}">${phoneView(ph)}</a>`).join('، ')}</div></div></div>
            ${p.phone && p.id !== me.id ? `<a class="btn wa small" target="_blank" rel="noopener" href="https://wa.me/${esc(p.phone)}">واتساب</a>` : ''}
          </div>`,
          )
          .join('')}</div>`
      : `<p class="empty">لا توجد نتائج.</p>`;
  };
  $('#q').addEventListener('input', draw);
  bindRegionPickers(view, draw);
  draw();
}

// ---------- notifications ----------
async function notificationsView() {
  const items = await api('GET', '/notifications');
  view.innerHTML = `
    <div class="stack">
      <h1>الإشعارات</h1>
      ${
        items.length
          ? `<div class="list">${items
              .map((n) => {
                const href = n.type === 'reminder_sender' ? `#/events/${n.event_id}/send/reminder` : n.type === 'account' && me.role === 'owner' ? '#/admin' : n.event_id ? `#/events/${n.event_id}` : null;
                const inner = `<div><div class="name">${esc(n.title)}</div>${n.body ? `<div class="muted">${esc(n.body)}</div>` : ''}<div class="muted">${fmtShort(n.created_at)}</div></div>`;
                return href ? `<a class="item ${n.read_at ? '' : 'unread'}" href="${href}">${inner}</a>` : `<div class="item ${n.read_at ? '' : 'unread'}">${inner}</div>`;
              })
              .join('')}</div>`
          : `<p class="empty">لا توجد إشعارات. تظهر هنا الدعوات والتذكيرات المرسلة لك.</p>`
      }
    </div>`;
  if (items.some((n) => !n.read_at)) {
    await api('POST', '/notifications/read');
    me.unread = 0;
    drawChrome();
  }
}

// ---------- my account ----------
async function meView() {
  await refreshMe();
  view.innerHTML = `
    <div class="stack">
      <h1>حسابي</h1>
      <form id="profile" class="panel">
        <div class="field"><label for="name">الاسم</label><input id="name" name="name" required maxlength="80" value="${esc(me.name)}" /></div>
        <div class="field"><label>المنطقة والمحافظة</label>${regionPicker(me.region_id)}</div>
        <div class="field"><button class="btn" type="submit">احفظ</button></div>
      </form>
      <section class="panel stack">
        <h2>أرقامي</h2>
        <div class="list">${me.phones
          .map(
            (ph) => `
          <div class="item">
            <div>${phoneView(ph.phone)} <span class="muted">${ph.is_primary ? 'الأساسي' : ph.status === 'pending' ? 'بانتظار الاعتماد' : ''}</span></div>
            <div class="row">
              ${!ph.is_primary && ph.status === 'approved' ? `<button class="btn ghost small primary" data-id="${ph.id}">اجعله الأساسي</button>` : ''}
              ${!ph.is_primary ? `<button class="btn danger small remove" data-id="${ph.id}">احذف</button>` : ''}
            </div>
          </div>`,
          )
          .join('')}</div>
        <form id="add-phone" class="row">
          <input name="phone" inputmode="tel" placeholder="رقم إضافي 05xxxxxxxx" required style="flex:1;min-width:10rem" aria-label="رقم إضافي" />
          <button class="btn ghost" type="submit">أضف الرقم</button>
        </form>
        <p class="hint">الرقم الأساسي هو الذي تصله الدعوات على الواتساب. الرقم الجديد يظهر في الدليل بعد اعتماده.</p>
      </section>
      ${
        matchMedia('(display-mode: standalone)').matches || navigator.standalone
          ? ''
          : `<section class="panel stack">
              <h2>ثبّت التطبيق على جوالك</h2>
              <p><strong>آيفون:</strong> افتح هذه الصفحة في Safari، اضغط زر المشاركة، ثم "إضافة إلى الشاشة الرئيسية".</p>
              <p><strong>أندرويد:</strong> في Chrome افتح القائمة (النقاط الثلاث)، ثم "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".</p>
              <p class="hint">بعدها يفتح التطبيق من أيقونته بملء الشاشة، وتبقى مسجلًا دخولك.</p>
            </section>`
      }
      <button class="btn danger" id="logout">تسجيل الخروج</button>
    </div>`;
  bindRegionPickers();
  onSubmit('#profile', async (data, form) => {
    await api('PATCH', '/me', { name: data.name, region_id: regionValue($('.region-picker', form)) });
    toast('حُفظ');
    await refreshMe();
  });
  onSubmit('#add-phone', async (data) => {
    const out = await api('POST', '/me/phones', data);
    toast(out.status === 'pending' ? 'أُضيف الرقم وينتظر الاعتماد' : 'أُضيف الرقم');
    meView();
  });
  onClick('.primary', async (el) => {
    await api('POST', `/me/phones/${el.dataset.id}/primary`);
    meView();
  });
  onClick('.remove', async (el) => {
    if (!confirm('حذف هذا الرقم؟')) return;
    await api('DELETE', `/me/phones/${el.dataset.id}`);
    meView();
  });
  onClick('#logout', async () => {
    await api('POST', '/auth/logout');
    me = null;
    drawChrome();
    go('/login');
  });
}

// ---------- owner ----------
async function adminView() {
  if (me.role !== 'owner') return go('/');
  cfg = await api('GET', '/config');
  const [pending, people] = await Promise.all([api('GET', '/admin/pending'), api('GET', '/people')]);
  view.innerHTML = `
    <div class="stack">
      <h1>الإدارة</h1>
      <section class="panel stack">
        <h2>طلبات بانتظار الاعتماد</h2>
        ${
          pending.accounts.length || pending.phones.length
            ? `<div class="list">
                ${pending.accounts.map((a) => `
                  <div class="item"><div><div class="name">${esc(a.name)}</div><div class="muted">${esc(a.region_name || 'بدون منطقة')} ${phoneView(a.phone)}</div>${a.claim ? '<div class="muted">يطلب حسابًا على رقم أضفته أنت. تأكد أنه صاحب الرقم.</div>' : ''}</div>
                  <div class="row"><button class="btn small approve" data-id="${a.id}">اعتمد</button><button class="btn danger small reject" data-id="${a.id}">ارفض</button></div></div>`).join('')}
                ${pending.phones.map((ph) => `
                  <div class="item"><div><div class="name">${esc(ph.name)}</div><div class="muted">رقم إضافي ${phoneView(ph.phone)}</div></div>
                  <div class="row"><button class="btn small approve-phone" data-id="${ph.id}">اعتمد</button><button class="btn danger small reject-phone" data-id="${ph.id}">ارفض</button></div></div>`).join('')}
              </div>`
            : '<p class="muted">لا توجد طلبات.</p>'
        }
      </section>
      <section class="panel stack">
        <h2>المناطق</h2>
        <div class="field"><label for="manage-main">اختر منطقة لعرض محافظاتها</label>
          <select id="manage-main"><option value="">المناطق الرئيسية</option>${mainRegions().map((r) => opt(r, null)).join('')}</select></div>
        <div id="region-rows"></div>
        <form id="add-region" class="row"><input name="name" required maxlength="60" style="flex:1;min-width:10rem" aria-label="الاسم" /><button class="btn ghost" type="submit">أضف</button></form>
      </section>
      <section class="panel">
        <h2>أضف شخصًا</h2>
        <form id="add-person">
          <div class="field"><label for="pname">الاسم</label><input id="pname" name="name" required maxlength="80" /></div>
          <div class="field"><label for="pphone">رقم الجوال</label><input id="pphone" name="phone" inputmode="tel" required placeholder="05xxxxxxxx" /></div>
          <div class="field"><label>المنطقة والمحافظة</label>${regionPicker(null)}</div>
          <div class="field"><button class="btn" type="submit">أضف إلى الدليل</button></div>
          <p class="hint">يظهر في الدليل فورًا وتصله الدعوات على الواتساب. ليدخل التطبيق أرسل له "رابط الدخول".</p>
        </form>
      </section>
      <section class="panel stack">
        <h2>كل الأشخاص (${people.length})</h2>
        <input id="q" type="search" placeholder="ابحث بالاسم" aria-label="بحث" />
        <div id="people"></div>
      </section>
    </div>`;

  const drawPeople = () => {
    const q = $('#q').value.trim();
    $('#people').innerHTML = `<div class="list">${people
      .filter((p) => !q || p.name.includes(q))
      .map(
        (p) => `
        <div class="item" data-id="${p.id}">
          <div><div class="name">${esc(p.name)}</div><div class="muted">${esc(p.region_name || 'بدون منطقة')} ${p.phone ? phoneView(p.phone) : ''} ${p.has_account ? '' : '، بلا حساب'}</div></div>
          ${p.role === 'owner' ? '<span class="tag">أنت</span>' : `<div class="row"><button class="btn ghost small edit-region">غيّر المنطقة</button><button class="btn ghost small link">رابط الدخول</button><button class="btn danger small del-person">احذف</button></div>`}
        </div>`,
      )
      .join('')}</div>`;
    onClick('.link', async (el) => {
      const out = await api('POST', `/admin/people/${el.closest('.item').dataset.id}/reset-link`);
      window.open(out.wa_url, '_blank', 'noopener');
      toast('الرابط جاهز في الواتساب. يعمل مرة واحدة ولمدة ٢٤ ساعة');
    });
    onClick('.del-person', async (el) => {
      if (!confirm('حذف هذا الشخص وأرقامه ومناسباته؟')) return;
      await api('DELETE', `/admin/people/${el.closest('.item').dataset.id}`);
      adminView();
    });
    // "change region" swaps the row's buttons for the two dropdowns
    onClick('.edit-region', async (el) => {
      const item = el.closest('.item');
      const person = people.find((p) => p.id === Number(item.dataset.id));
      el.parentElement.innerHTML = `${regionPicker(person.region_id)}<button class="btn small save-region">احفظ</button>`;
      bindRegionPickers(item);
      onClick('.save-region', async () => {
        await api('PATCH', `/admin/people/${person.id}`, { region_id: regionValue($('.region-picker', item)) });
        toast('تغيّرت المنطقة');
        adminView();
      });
    });
  };
  $('#q').addEventListener('input', drawPeople);
  drawPeople();

  const act = (sel, method, path, ask) =>
    onClick(sel, async (el) => {
      if (ask && !confirm(ask)) return;
      await api(method, path(el.dataset.id));
      adminView();
    });
  act('.approve', 'POST', (id) => `/admin/people/${id}/approve`);
  act('.reject', 'POST', (id) => `/admin/people/${id}/reject`, 'رفض هذا الطلب؟');
  act('.approve-phone', 'POST', (id) => `/admin/phones/${id}/approve`);
  act('.reject-phone', 'DELETE', (id) => `/admin/phones/${id}`, 'رفض هذا الرقم؟');
  const drawRegions = () => {
    const mainId = Number($('#manage-main').value) || null;
    const rows = mainId ? governorates(mainId) : mainRegions();
    $('#add-region input').placeholder = mainId ? 'اسم محافظة جديدة' : 'اسم منطقة رئيسية جديدة';
    $('#region-rows').innerHTML = `<div class="list">${
      rows.map((r) => `<div class="item"><span class="name">${esc(r.name)}</span><div class="row"><button class="btn ghost small rename-region" data-id="${r.id}" data-name="${esc(r.name)}">غيّر الاسم</button><button class="btn danger small del-region" data-id="${r.id}">احذف</button></div></div>`).join('') ||
      '<p class="muted" style="padding:.75rem">لا توجد محافظات. أضف أول واحدة.</p>'
    }</div>`;
    onClick('.del-region', async (el) => {
      if (!confirm(mainId ? 'حذف المحافظة؟ يبقى أعضاؤها بدون منطقة.' : 'حذف المنطقة ومحافظاتها كلها؟ يبقى أعضاؤها بدون منطقة.')) return;
      await api('DELETE', `/admin/regions/${el.dataset.id}`);
      adminView();
    });
    onClick('.rename-region', async (el) => {
      const name = prompt('الاسم الجديد', el.dataset.name);
      if (!name) return;
      await api('PATCH', `/admin/regions/${el.dataset.id}`, { name });
      adminView();
    });
  };
  $('#manage-main').addEventListener('change', drawRegions);
  drawRegions();
  bindRegionPickers($('#add-person'));
  onSubmit('#add-region', async (data) => {
    await api('POST', '/admin/regions', { name: data.name, parent_id: Number($('#manage-main').value) || null });
    toast('أُضيفت');
    adminView();
  });
  onSubmit('#add-person', async (data, form) => {
    await api('POST', '/admin/people', { ...data, region_id: regionValue($('.region-picker', form)) });
    toast('أُضيف إلى الدليل');
    adminView();
  });
}

// ---------- router ----------
const routes = [
  [/^\/login$/, loginView, true],
  [/^\/register$/, registerView, true],
  [/^\/reset\/([a-f0-9]+)$/, resetView, true],
  [/^\/$/, eventsView],
  [/^\/events\/new$/, () => eventFormView(null)],
  [/^\/events\/(\d+)$/, eventView],
  [/^\/events\/(\d+)\/edit$/, eventFormView],
  [/^\/events\/(\d+)\/send(?:\/(reminder))?$/, sendView],
  [/^\/people$/, peopleView],
  [/^\/notifications$/, notificationsView],
  [/^\/me$/, meView],
  [/^\/admin$/, adminView],
];

async function render() {
  const path = location.hash.slice(1) || '/';
  for (const [re, fn, open] of routes) {
    const m = path.match(re);
    if (!m) continue;
    if (!open && !me) {
      sessionStorage.setItem('after-login', path);
      return go('/login');
    }
    drawChrome();
    try {
      await fn(...m.slice(1));
    } catch (e) {
      if (e.status === 401) {
        me = null;
        return go('/login');
      }
      view.innerHTML = `<div class="empty"><p>${esc(e.message)}</p><p><a href="#/">ارجع إلى المناسبات</a></p></div>`;
    }
    view.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    return;
  }
  go('/');
}

window.addEventListener('hashchange', render);
(async () => {
  try {
    cfg = await api('GET', '/config');
  } catch {
    /* defaults are enough to show the sign-in page */
  }
  await refreshMe();
  render();
  setInterval(() => me && !document.hidden && refreshMe(), 60_000);
})();
