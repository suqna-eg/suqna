'use strict';
const $app = document.getElementById('app');
let CFG = { categories: [], govs: [] };
let USER = null;
const KEYS = 'souqna.keys';
const getKeys = () => { try { return JSON.parse(localStorage.getItem(KEYS)) || {} } catch (e) { return {} } };
const setKey = (id, k) => { try { const o = getKeys(); o[id] = k; localStorage.setItem(KEYS, JSON.stringify(o)); } catch (e) {} };
const delKey = id => { try { const o = getKeys(); delete o[id]; localStorage.setItem(KEYS, JSON.stringify(o)); } catch (e) {} };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('en-US');
const num = n => nf.format(n);
const en = v => String(v == null ? '' : v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const catName = id => (CFG.categories.find(c => c.id === id) || {}).name || '';
const STATUS = { published: 'منشور', unpublished: 'غير منشور', suspended: 'موقوف من الإدارة', deleted: 'محذوف', reserved: 'محجوز', sold: 'تم البيع' };
const subName = (cid, sid) => { const c = CFG.categories.find(c => c.id === cid); const x = c && c.subs && c.subs.find(x => x.id === sid); return x ? x.name : ''; };
const I = {
  chev: '<svg class="i" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  back: '<svg class="i" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  phone: '<svg class="i" viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>',
  wa: '<svg class="i" viewBox="0 0 24 24"><path d="M3 21l1.6-4.8A8.5 8.5 0 1112 20.5a8.4 8.4 0 01-4-1z"/><path d="M9 9c0 3 3 6 6 6l1-2-2-1-1 .8c-.8-.4-1.4-1-1.8-1.8L12 10l-1-2z"/></svg>',
  box: '<svg class="i" viewBox="0 0 24 24"><path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/></svg>',
  close: '<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  g: '<svg width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 010-9.4l-7.9-6.1a24 24 0 000 21.6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>'
};
function reLine(a) { if (!a.re) return ''; const r = a.re; return [r.area ? num(r.area) + ' م²' : '', r.rooms != null ? num(r.rooms) + ' غرف' : '', r.floor != null ? 'الدور ' + num(r.floor) : ''].filter(Boolean).join(' - '); }
const dealBadge = a => a.deal ? `<span class="badge deal">${a.deal === 'own' ? 'تمليك' : 'إيجار'}</span>` : '';
function priceHtml(a) {
  if (a.type === 'want') return a.price == null ? `<span class="price">ميزانية مفتوحة</span>` : `<span class="price"><small>الميزانية </small>${num(a.price)} <small>ج.م</small></span>`;
  if (a.price == null) return `<span class="price">${a.negotiable ? 'السعر بالتفاهم' : 'اتصل لمعرفة السعر'}</span>`;
  return `<span class="price">${num(a.price)} <small>ج.م${a.negotiable ? ' - قابل للتفاوض' : ''}</small></span>`;
}
function ago(t) {
  const s = Math.max(1, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return 'الآن';
  const m = Math.floor(s / 60); if (m < 60) return m === 1 ? 'من دقيقة' : m === 2 ? 'من دقيقتين' : m <= 10 ? `من ${num(m)} دقائق` : `من ${num(m)} دقيقة`;
  const h = Math.floor(m / 60); if (h < 24) return h === 1 ? 'من ساعة' : h === 2 ? 'من ساعتين' : h <= 10 ? `من ${num(h)} ساعات` : `من ${num(h)} ساعة`;
  const d = Math.floor(h / 24); if (d < 30) return d === 1 ? 'من يوم' : d === 2 ? 'من يومين' : d <= 10 ? `من ${num(d)} أيام` : `من ${num(d)} يوم`;
  return new Date(t).toLocaleDateString('ar-EG-u-nu-latn');
}
const fullDate = t => new Date(t).toLocaleDateString('ar-EG-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' });
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3000); }
async function api(path, opts) {
  let r;
  try { r = await fetch(path, opts); } catch (e) { throw new Error('مفيش اتصال بالإنترنت أو السيرفر مش متاح'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'حصل خطأ');
  return j;
}
const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const skel = n => `<div class="grid">${Array.from({ length: n }, () => '<div class="skc"><div class="sk" style="aspect-ratio:4/3"></div><div class="sk"></div><div class="sk" style="width:60%"></div></div>').join('')}</div>`;
const section = (title, more) => `<div class="sec"><h2>${title}</h2><span class="ln"></span>${more || ''}</div>`;
const empty = (t, s, btn) => `<div class="empty">${I.box.replace('class="i"', 'class="i" style="width:48px;height:48px"')}<b>${t}</b>${s || ''}${btn || ''}</div>`;
function card(a, feat) {
  const img = a.images && a.images[0];
  return `<a class="card ${feat ? 'feat' : ''}" href="#/ad/${a.id}">
    <div class="ph">${img ? `<img src="${esc(img)}" alt="${esc(a.title)}" ${feat ? '' : 'loading="lazy"'}>` : `<div class="noimg">${esc(catName(a.cat))}<br>بدون صورة</div>`}
      <div class="tags"><span class="badge ${a.type}">${a.type === 'want' ? 'مطلوب' : 'للبيع'}</span>${dealBadge(a)}${a.reserved ? '<span class="badge st">محجوز</span>' : ''}${a.sample ? '<span class="badge sample">مثال</span>' : ''}</div></div>
    <div class="bd">${priceHtml(a)}<div class="ttl">${esc(a.title)}</div>${a.re ? `<div class="meta">${reLine(a)}</div>` : ''}
    <div class="meta">${esc(a.gov)}${a.city ? ' - ' + esc(a.city) : ''} · ${ago(a.createdAt)}</div></div></a>`;
}

// ---------- header / mega menu ----------
const mega = document.getElementById('mega');
function buildMega() {
  document.getElementById('megain').innerHTML = `<h3>كل الأقسام</h3><div class="mgrid">
  <a class="mi" href="#/search">كل الإعلانات${I.chev}</a>
  ${CFG.categories.map(c => c.subs && c.subs.length ? `<div><button class="mi" data-tog="${c.id}">${esc(c.name)}${I.chev}</button><div class="msub" id="ms-${c.id}"><a href="#/search?cat=${c.id}">كل ${esc(c.name)}</a>${c.subs.map(x => `<a href="#/search?cat=${c.id}&sub=${x.id}">${esc(x.name)}</a>`).join('')}</div></div>` : `<a class="mi" href="#/search?cat=${c.id}">${esc(c.name)}${I.chev}</a>`).join('')}</div>`;
}
function megaToggle(on) {
  mega.classList.toggle('on', on);
  const b = document.getElementById('catbtn'); b.setAttribute('aria-expanded', on);
  b.querySelector('span').textContent = on ? 'إغلاق' : 'الأقسام';
  document.body.style.overflow = on ? 'hidden' : '';
}
document.getElementById('catbtn').onclick = () => megaToggle(!mega.classList.contains('on'));
mega.onclick = e => {
  const t = e.target.closest('[data-tog]');
  if (t) { t.classList.toggle('open'); document.getElementById('ms-' + t.dataset.tog).classList.toggle('on'); return; }
  if (e.target.closest('a')) megaToggle(false);
};
document.addEventListener('keydown', e => { if (e.key === 'Escape') megaToggle(false); });
document.getElementById('hs').onsubmit = e => { e.preventDefault(); location.hash = '#/search?q=' + encodeURIComponent(e.target.q.value.trim()); };
function updateNav() {
  const av = USER ? `<a href="#/account" class="avatar" aria-label="حسابي">${USER.picture ? `<img src="${esc(USER.picture)}" alt="" referrerpolicy="no-referrer">` : esc((USER.name || '؟').charAt(0))}</a>` : `<a href="#/account" class="lnk">دخول</a>`;
  document.getElementById('nav').innerHTML = `<a href="#/mine" class="lnk">إعلاناتي</a>${av}<a href="#/new" class="btn btn-accent btn-sm">${I.plus}<span>أضف إعلان</span></a>`;
}
function markNav(p) { document.querySelectorAll('#bnav a').forEach(a => a.classList.toggle('on', a.dataset.n === p)); }

// ---------- routing ----------
function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [p, qs] = h.split('?');
  return { parts: p.split('/').filter(Boolean), q: new URLSearchParams(qs || '') };
}
let lastHit = '';
function hit(parts) {
  const sig = location.hash; if (sig === lastHit) return; lastHit = sig;
  const adId = parts[0] === 'ad' ? parts[1] : null;
  try { fetch('/api/hit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ad: adId, key: adId ? getKeys()[adId] : undefined }), keepalive: true }).catch(() => {}); } catch (e) {}
}
async function route() {
  window.scrollTo(0, 0); megaToggle(false);
  document.body.classList.remove('hasCta'); $app.onclick = null;
  const { parts, q } = parseHash();
  hit(parts);
  markNav(!parts.length ? 'home' : { search: 'search', new: 'new', edit: 'new', mine: 'mine', account: 'account', login: 'account' }[parts[0]] || '');
  document.title = 'سوقنا - بيع واشتري في مصر';
  try {
    if (!CFG.categories.length) { CFG = await api('/api/config'); buildMega(); }
    if (!parts.length) return await home();
    if (parts[0] === 'search') return await search(q);
    if (parts[0] === 'ad') return await adPage(parts[1]);
    if (parts[0] === 'new') return await form(null);
    if (parts[0] === 'edit') return await form(parts[1]);
    if (parts[0] === 'mine') return await mine(q);
    if (parts[0] === 'account' || parts[0] === 'login') return await account();
    if (parts[0] === 'about' || parts[0] === 'privacy' || parts[0] === 'terms') return staticPage(parts[0]);
    $app.innerHTML = empty('الصفحة مش موجودة', '', '<br><a class="btn btn-accent" href="#/">الرئيسية</a>');
  } catch (e) {
    $app.innerHTML = `<div class="err" style="margin-top:20px">${esc(e.message)}</div><a class="btn" href="#/">الرئيسية</a>`;
  }
}
window.addEventListener('hashchange', route);

// ---------- home ----------
async function home() {
  const quick = CFG.categories.slice(0, 6);
  $app.innerHTML = `<section class="hero"><div>
    <h1>بيع واشتري في مصر بسهولة</h1><p>إعلانات مجانية. اتواصل مع البائع مباشرة بالتليفون أو واتساب.</p>
    <form id="sf" role="search"><input name="q" type="search" placeholder="دوّر على عربية، شقة، موبايل..." aria-label="بحث"><button class="btn btn-accent" type="submit">بحث</button></form>
    <div class="quick">${quick.map(c => `<a href="#/search?cat=${c.id}">${esc(c.name)}</a>`).join('')}</div></div></section>
    <div id="res">${section('أحدث الإعلانات')}${skel(8)}</div>`;
  document.getElementById('sf').onsubmit = e => { e.preventDefault(); location.hash = '#/search?q=' + encodeURIComponent(e.target.q.value.trim()); };
  const { ads } = await api('/api/ads');
  const r = document.getElementById('res'); if (!r) return;
  r.innerHTML = ads.length ? `${section('أحدث الإعلانات', '<a class="more" href="#/search">عرض الكل</a>')}<div class="grid">${ads.map((a, i) => card(a, i === 0)).join('')}</div>` : section('أحدث الإعلانات') + empty('لسه مفيش إعلانات', 'كن أول واحد يضيف إعلان.', '<br><a class="btn btn-accent" href="#/new">أضف إعلان</a>');
}

// ---------- search ----------
let showFilters = false;
async function search(q) {
  const st = { sub: q.get('sub') || '', deal: q.get('deal') || '', q: q.get('q') || '', cat: q.get('cat') || '', gov: q.get('gov') || '', type: q.get('type') || '', min: q.get('min') || '', max: q.get('max') || '', sort: q.get('sort') || 'new' };
  const go = patch => { const n = { ...st, ...patch }; if ('cat' in patch) { n.sub = ''; n.deal = ''; } const p = new URLSearchParams(); for (const k in n) if (n[k] && !(k === 'sort' && n[k] === 'new')) p.set(k, n[k]); location.hash = '#/search' + (p.toString() ? '?' + p : ''); };
  const cat = CFG.categories.find(c => c.id === st.cat);
  const title = st.q ? `نتائج البحث: ${esc(st.q)}` : cat ? (st.sub ? esc(cat.name) + ' - ' + esc(subName(st.cat, st.sub)) : esc(cat.name)) : 'كل الإعلانات';
  $app.innerHTML = `<div class="crumb"><a href="#/">الرئيسية</a> / ${cat ? esc(cat.name) : 'بحث'}</div>
  <form id="sf" role="search" style="padding:0;background:none;margin:8px 0"><div style="display:flex;background:#fff;border:1px solid #c9ccd1;border-radius:6px;overflow:hidden"><input name="q" type="search" value="${esc(st.q)}" placeholder="دوّر على أي حاجة..." aria-label="بحث" style="flex:1;border:0;padding:12px 14px;min-width:0;font-size:16px"><button class="btn btn-ink" style="border-radius:0;min-height:48px" type="submit">بحث</button></div></form>
  ${cat && cat.subs && cat.subs.length ? `<div class="bar" style="margin-top:4px"><div class="seg" style="overflow:auto;max-width:100%"><button data-s="" class="${st.sub ? '' : 'on'}">الكل</button>${cat.subs.map(x => `<button data-s="${x.id}" class="${st.sub === x.id ? 'on' : ''}" style="white-space:nowrap">${esc(x.name)}</button>`).join('')}</div></div>` : ''}
  ${st.cat === 'realestate' ? `<div class="seg" id="dl" style="margin-bottom:8px"><button data-d="" class="${st.deal ? '' : 'on'}">تمليك وإيجار</button><button data-d="own" class="${st.deal === 'own' ? 'on' : ''}">تمليك</button><button data-d="rent" class="${st.deal === 'rent' ? 'on' : ''}">إيجار</button></div>` : ''}
  <div class="bar"><div class="seg" id="tp"><button data-t="" class="${st.type ? '' : 'on'}">الكل</button><button data-t="sell" class="${st.type === 'sell' ? 'on' : ''}">للبيع</button><button data-t="want" class="${st.type === 'want' ? 'on' : ''}">مطلوب</button></div>
  <button class="btn btn-sm" id="ftog" aria-expanded="${showFilters}">فلترة وترتيب</button></div>
  ${showFilters ? `<div class="filters"><div class="full"><label class="f" for="fg">المحافظة</label><select class="in" id="fg"><option value="">كل المحافظات</option>${CFG.govs.map(g => `<option ${st.gov === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
    <div><label class="f" for="fmin">أقل سعر</label><input class="in" id="fmin" inputmode="numeric" value="${esc(st.min)}" placeholder="0"></div>
    <div><label class="f" for="fmax">أعلى سعر</label><input class="in" id="fmax" inputmode="numeric" value="${esc(st.max)}" placeholder="بدون حد"></div>
    <div class="full"><label class="f" for="fs">الترتيب</label><select class="in" id="fs"><option value="new" ${st.sort === 'new' ? 'selected' : ''}>الأحدث</option><option value="cheap" ${st.sort === 'cheap' ? 'selected' : ''}>الأرخص</option><option value="exp" ${st.sort === 'exp' ? 'selected' : ''}>الأغلى</option></select></div>
    <button class="btn btn-ink" id="fok">تطبيق</button><button class="btn" id="fclr">مسح</button></div>` : ''}
  <div id="res">${section(title)}${skel(8)}</div>`;
  document.getElementById('sf').onsubmit = e => { e.preventDefault(); go({ q: e.target.q.value.trim() }); };
  $app.onclick = e => {
    const s = e.target.closest('[data-s]'), d = e.target.closest('[data-d]'), t = e.target.closest('[data-t]');
    if (s) go({ sub: s.dataset.s }); else if (d) go({ deal: d.dataset.d }); else if (t) go({ type: t.dataset.t });
    else if (e.target.closest('#ftog')) { showFilters = !showFilters; search(q); }
    else if (e.target.closest('#fok')) go({ gov: fg.value, min: en(fmin.value).replace(/\D/g, ''), max: en(fmax.value).replace(/\D/g, ''), sort: fs.value });
    else if (e.target.closest('#fclr')) go({ gov: '', min: '', max: '', sort: 'new' });
  };
  const p = new URLSearchParams(); for (const k of ['q', 'cat', 'sub', 'deal', 'gov', 'type', 'min', 'max', 'sort']) if (st[k]) p.set(k, st[k]);
  const { total, ads } = await api('/api/ads?' + p);
  const r = document.getElementById('res'); if (!r) return;
  r.innerHTML = section(title, `<span class="meta">${num(total)} إعلان</span>`) + (ads.length ? `<div class="grid">${ads.map(a => card(a)).join('')}</div>` : empty('مفيش نتايج', 'جرّب تغيّر البحث أو الفلاتر.', '<br><a class="btn btn-accent" href="#/new">أضف إعلان</a>'));
}

// ---------- ad page ----------
async function adPage(id) {
  $app.innerHTML = `<div class="detail"><div class="sk" style="aspect-ratio:4/3"></div><div class="sk" style="height:300px"></div></div>`;
  const a = await api('/api/ads/' + encodeURIComponent(id));
  const imgs = a.images || [];
  const gal = imgs.length
    ? `<div class="gal-w"><div class="gal" id="gal">${imgs.map((u, i) => `<div><img src="${esc(u)}" alt="${esc(a.title)} - صورة ${i + 1}"></div>`).join('')}</div>${imgs.length > 1 ? `<span class="gcount" id="gc" dir="ltr">1 / ${num(imgs.length)}</span><button class="gnav r" id="gp" aria-label="السابقة">&rsaquo;</button><button class="gnav l" id="gn" aria-label="التالية">&lsaquo;</button>` : ''}</div>${imgs.length > 1 ? `<div class="thumbs" id="th">${imgs.map((u, i) => `<img src="${esc(u)}" alt="" data-i="${i}" class="${i ? '' : 'on'}">`).join('')}</div>` : ''}`
    : `<div class="gal-w"><div class="noimg" style="aspect-ratio:4/3">بدون صور</div></div>`;
  const isW = a.type === 'want';
  document.title = a.title + ' - سوقنا';
  const waNum = '20' + String(a.whatsapp || a.phone).slice(1);
  const cta = a.sold ? `<div class="note" style="margin:0"><b>تم البيع.</b> الإعلان ده اتباع.</div>`
    : `<div class="cta"><a class="btn btn-wa" id="bwa" href="https://wa.me/${waNum}?text=${encodeURIComponent('السلام عليكم، بخصوص إعلانك "' + a.title + '" على سوقنا')}" target="_blank" rel="noopener">${I.wa}واتساب</a><a class="btn btn-ink" id="bcall" href="tel:${esc(a.phone)}">${I.phone}اتصل</a></div>`;
  const kv = [['القسم', catName(a.cat) + (a.sub ? ' - ' + subName(a.cat, a.sub) : '')]];
  if (a.deal) kv.push(['النوع', a.deal === 'own' ? 'تمليك (بيع)' : 'إيجار']);
  if (a.re) { kv.push(['المساحة', num(a.re.area) + ' م²']); if (a.re.rooms != null) kv.push(['عدد الغرف', num(a.re.rooms)]); if (a.re.floor != null) kv.push(['الدور', num(a.re.floor)]); if (a.re.finish) kv.push(['التشطيب', a.re.finish]); }
  kv.push(['المكان', a.gov + (a.city ? ' - ' + a.city : '')], ['التاريخ', fullDate(a.createdAt)], ['المشاهدات', num(a.views || 0)], ['عدد المشاهدين', num(a.uviews || 0)]);
  const mine_ = !!getKeys()[a.id] || false;
  $app.innerHTML = `<div class="crumb"><a href="#/">الرئيسية</a> / <a href="#/search?cat=${a.cat}">${esc(catName(a.cat))}</a></div>
  <div class="detail"><div class="d-gal">${gal}</div>
  <div class="side"><div class="panel">
    <div style="display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap"><span class="badge ${a.type}">${isW ? 'مطلوب' : 'للبيع'}</span>${dealBadge(a)}${a.reserved ? '<span class="badge st">محجوز</span>' : ''}${a.sold ? '<span class="badge st">تم البيع</span>' : ''}${a.sample ? '<span class="badge sample">إعلان تجريبي</span>' : ''}</div>
    <h1 style="margin:0 0 6px;font-size:26px;line-height:1.45">${esc(a.title)}</h1>
    <div class="big">${priceHtml(a)}</div>
    <dl class="kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
  <div class="panel" style="margin-top:12px"><b>${isW ? 'صاحب الطلب' : 'البائع'}</b>
    <dl class="kv"><dt>الاسم</dt><dd>${esc(a.name)}</dd><dt>التليفون</dt><dd dir="ltr" style="text-align:right">${esc(a.phone)}</dd>${a.whatsapp && a.whatsapp !== a.phone ? `<dt>واتساب</dt><dd dir="ltr" style="text-align:right">${esc(a.whatsapp)}</dd>` : ''}</dl>
    <div class="hint">التعامل مباشر مع صاحب الإعلان. الموقع مش طرف في الصفقة.</div>
    <div class="cta-fixed" style="margin-top:12px">${cta}</div></div>
  ${mine_ ? `<a class="btn" style="width:100%;margin-top:12px" href="#/edit/${a.id}">تعديل إعلاني</a>` : ''}
  </div>
  <div class="panel d-desc"><b style="font-size:19px">${isW ? 'تفاصيل الطلب' : 'الوصف'}</b><p class="desc" style="margin:8px 0 0">${esc(a.desc)}</p></div></div>
  <div id="sim"></div>`;
  document.body.classList.add('hasCta');
  const g = document.getElementById('gal');
  if (g && imgs.length > 1) {
    const cur = () => Math.min(imgs.length - 1, Math.round(Math.abs(g.scrollLeft) / g.clientWidth));
    const upd = () => { const i = cur(); document.getElementById('gc').textContent = `${num(i + 1)} / ${num(imgs.length)}`; document.querySelectorAll('#th img').forEach((t, k) => t.classList.toggle('on', k === i)); };
    g.addEventListener('scroll', upd, { passive: true });
    const step = d => g.scrollBy({ left: d * g.clientWidth * (getComputedStyle(g).direction === 'rtl' ? -1 : 1), behavior: 'smooth' });
    document.getElementById('gp').onclick = () => step(-1);
    document.getElementById('gn').onclick = () => step(1);
    document.getElementById('th').onclick = e => { const t = e.target.closest('[data-i]'); if (t) g.scrollTo({ left: +t.dataset.i * g.clientWidth * (getComputedStyle(g).direction === 'rtl' ? -1 : 1), behavior: 'smooth' }); };
  }
  try {
    const r = await api('/api/ads?cat=' + encodeURIComponent(a.cat));
    const sim = r.ads.filter(x => x.id !== a.id).slice(0, 4);
    const el = document.getElementById('sim');
    if (el && sim.length) el.innerHTML = section('إعلانات مشابهة', `<a class="more" href="#/search?cat=${a.cat}">عرض الكل</a>`) + `<div class="grid">${sim.map(x => card(x)).join('')}</div>`;
  } catch (e) {}
}

// ---------- account ----------
async function account() {
  if (USER) {
    $app.innerHTML = `<h1 class="pt">حسابي</h1><div class="prof"><div class="avatar">${USER.picture ? `<img src="${esc(USER.picture)}" alt="" referrerpolicy="no-referrer">` : esc(USER.name.charAt(0))}</div><div><b>${esc(USER.name)}</b><div class="meta" dir="ltr" style="text-align:right">${esc(USER.email)}</div></div></div>
    <div style="display:grid;gap:10px;max-width:420px"><a class="btn btn-accent" href="#/new">${I.plus}أضف إعلان</a><a class="btn" href="#/mine">إعلاناتي</a><button class="btn btn-danger" id="lo">تسجيل الخروج</button></div>`;
    document.getElementById('lo').onclick = async () => { await post('/api/logout', {}); USER = null; updateNav(); toast('تم تسجيل الخروج'); location.hash = '#/'; };
    return;
  }
  $app.innerHTML = `<div class="formw"><h1 class="pt">الدخول إلى سوقنا</h1><div class="panel">
    <p style="margin-top:0">سجّل دخول بحساب جوجل علشان تلاقي كل إعلاناتك في مكان واحد وتعدّلها من أي جهاز. مفيش رقم سري تحفظه.</p>
    <a class="gbtn" href="/auth/google">${I.g}الدخول بجوجل</a>
    <div class="hint" style="margin-top:10px">بنستخدم اسمك وإيميلك وصورتك من جوجل بس. مش بنشوف باسورد جوجل بتاعك.</div></div>
    <div class="note">تقدر تضيف إعلان من غير تسجيل بالاسم والرقم. الإعلان بيتحفظ على جهازك علشان تعدّله، ولو سجلت بجوجل بعدين من نفس الجهاز بيتربط بحسابك تلقائيًا.</div></div>`;
}
function resizeImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const max = 1280, k = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      c.toBlob(b => { URL.revokeObjectURL(url); b ? res(b) : rej(new Error('تعذر معالجة الصورة')); }, 'image/jpeg', 0.82);
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('الملف ده مش صورة يقدر الموبايل يقرأها')); };
    im.src = url;
  });
}

// ---------- form (stepper) ----------
async function form(editId) {
  let ad = null;
  if (editId) {
    const r = await post('/api/my', { keys: getKeys() });
    ad = r.ads.find(x => x.id === editId);
    if (!ad) throw new Error('الإعلان مش موجود أو مش بتاعك. افتحه من نفس الجهاز اللي نشرته منه، أو سجّل دخول بجوجل.');
  }
  const d = ad || { type: 'sell', title: '', desc: '', price: '', negotiable: false, cat: '', gov: '', city: '', name: USER ? USER.name : '', phone: '', whatsapp: '', images: [] };
  let images = [...(d.images || [])], uploading = 0, type = d.type, deal = d.deal || '', step = 1, pending = [];
  const sameWa = !d.whatsapp || d.whatsapp === d.phone;
  const val = {};
  $app.innerHTML = `<div class="formw"><h1 class="pt">${ad ? 'تعديل الإعلان' : 'أضف إعلان'}</h1>
  <div class="steps" id="steps"><div>التفاصيل</div><div>الصور والمكان</div><div>بيانات التواصل</div></div>
  <form id="f" novalidate class="panel">
   <section data-s="1">
    <div class="field"><div class="seg" id="ft"><button type="button" data-t="sell">عندي حاجة للبيع</button><button type="button" data-t="want">عايز أشتري</button></div></div>
    <div class="field"><label class="f" for="title">عنوان الإعلان</label><input class="in" id="title" maxlength="90" value="${esc(d.title)}" placeholder="مثال: آيفون 13 بحالة جيدة"><div class="fe" id="e-title"></div></div>
    <div class="field"><label class="f" for="cat">القسم</label><select class="in" id="cat"><option value="">اختار القسم</option>${CFG.categories.map(c => `<option value="${c.id}" ${d.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><div class="fe" id="e-cat"></div></div>
    <div id="rewrap" hidden>
      <div class="field"><label class="f" for="rsub">نوع العقار</label><select class="in" id="rsub"><option value="">اختار النوع</option></select><div class="fe" id="e-rsub"></div></div>
      <div class="field"><div class="seg" id="dealseg"><button type="button" data-d="own">تمليك (بيع)</button><button type="button" data-d="rent">إيجار</button></div></div>
      <div class="field"><label class="f" for="area">المساحة (متر مربع)</label><input class="in" id="area" inputmode="numeric"><div class="fe" id="e-area"></div></div>
      <div class="field" style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="f" for="rooms">عدد الغرف</label><input class="in" id="rooms" inputmode="numeric"></div><div><label class="f" for="floor">الدور</label><input class="in" id="floor" inputmode="numeric"></div></div>
      <div class="field"><label class="f" for="finish">التشطيب</label><select class="in" id="finish"><option value="">غير محدد</option>${(CFG.finish || []).map(x => `<option>${x}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label class="f" for="desc">الوصف</label><textarea class="in" id="desc" maxlength="3000" placeholder="اكتب التفاصيل: الحالة، المواصفات، طريقة الاستلام...">${esc(d.desc)}</textarea><div class="fe" id="e-desc"></div></div>
    <div class="field"><label class="f" for="price" id="plabel">السعر (جنيه)</label><input class="in" id="price" inputmode="numeric" value="${d.price == null ? '' : d.price}" placeholder="اتركه فاضي لو مش عايز تكتب سعر"><label class="chk"><input type="checkbox" id="neg" ${d.negotiable ? 'checked' : ''}><span id="neglabel">قابل للتفاوض</span></label></div>
   </section>
   <section data-s="2" hidden>
    <div class="field"><label class="f">الصور (حتى 8)</label><label class="drop" id="drop" for="files"><b>اسحب الصور هنا أو اضغط للاختيار</b>أول صورة هي صورة الغلاف</label><input type="file" id="files" accept="image/*" multiple style="position:absolute;opacity:0;width:1px;height:1px"><div class="imgs" id="imgs"></div></div>
    <div class="field"><label class="f" for="gov">المحافظة</label><select class="in" id="gov"><option value="">اختار المحافظة</option>${CFG.govs.map(g => `<option ${d.gov === g ? 'selected' : ''}>${g}</option>`).join('')}</select><div class="fe" id="e-gov"></div></div>
    <div class="field"><label class="f" for="city">المدينة / المنطقة (اختياري)</label><input class="in" id="city" maxlength="60" value="${esc(d.city)}"></div>
   </section>
   <section data-s="3" hidden>
    <div class="field"><label class="f" for="name">اسمك</label><input class="in" id="name" maxlength="50" value="${esc(d.name)}" autocomplete="name"><div class="fe" id="e-name"></div></div>
    <div class="field"><label class="f" for="phone">رقم التليفون</label><input class="in" id="phone" type="tel" inputmode="tel" dir="ltr" style="text-align:right" value="${esc(d.phone)}" placeholder="01012345678" autocomplete="tel"><div class="hint">رقم مصري من 11 رقم بيبدأ بـ 010 أو 011 أو 012 أو 015. هيظهر للمشترين على الإعلان.</div><div class="fe" id="e-phone"></div></div>
    <div class="field"><label class="chk"><input type="checkbox" id="same" ${sameWa ? 'checked' : ''}><span>رقم الواتساب هو نفس رقم التليفون</span></label><div id="wawrap" ${sameWa ? 'hidden' : ''} style="margin-top:8px"><label class="f" for="wa">رقم الواتساب</label><input class="in" id="wa" type="tel" inputmode="tel" dir="ltr" style="text-align:right" value="${esc(sameWa ? '' : d.whatsapp)}" placeholder="01012345678"><div class="fe" id="e-wa"></div></div></div>
    ${!ad && !USER ? `<div class="note">الإعلان هيتحفظ على جهازك علشان تعدّله وتمسحه. لو عايز تلاقيه من أي جهاز، <a href="/auth/google" style="text-decoration:underline;font-weight:700">سجّل دخول بجوجل</a> قبل ما تنشر.</div>` : ''}
   </section>
   <div id="msg"></div>
   <div class="fnav"><button type="button" class="btn" id="prev" hidden>السابق</button><button type="button" class="btn btn-accent" id="next">التالي</button><button type="submit" class="btn btn-accent" id="sub" hidden>${ad ? 'حفظ التعديلات' : 'انشر الإعلان'}</button></div>
  </form></div>`;
  const $ = id => document.getElementById(id);
  const phoneNorm = p => { p = en(p).replace(/[\s\-+]/g, ''); if (p.startsWith('0020')) p = '0' + p.slice(4); else if (p.startsWith('20') && p.length === 12) p = '0' + p.slice(2); return p; };
  const phoneOk = p => /^01[0125]\d{8}$/.test(p);
  const setErr = (k, m) => { const e = $('e-' + k); if (e) e.textContent = m || ''; const i = $(k); if (i) i.classList.toggle('bad', !!m); };
  const syncType = () => {
    document.querySelectorAll('#ft button').forEach(b => b.classList.toggle('on', b.dataset.t === type));
    $('plabel').textContent = type === 'want' ? 'الميزانية المتوقعة (جنيه)' : 'السعر (جنيه)';
    $('neglabel').textContent = type === 'want' ? 'الميزانية قابلة للزيادة' : 'قابل للتفاوض';
  };
  const reCat = CFG.categories.find(c => c.id === 'realestate');
  const syncRe = () => {
    const on = $('cat').value === 'realestate';
    $('rewrap').hidden = !on;
    if (on && $('rsub').options.length < 2) reCat.subs.forEach(x => $('rsub').add(new Option(x.name, x.id)));
    document.querySelectorAll('#dealseg button').forEach(b => b.classList.toggle('on', b.dataset.d === deal));
  };
  $('cat').onchange = syncRe;
  $('dealseg').onclick = e => { const b = e.target.closest('[data-d]'); if (b) { deal = b.dataset.d; syncRe(); } };
  $('rsub').onchange = () => { if ($('rsub').value === 'apt_sale') deal = 'own'; if ($('rsub').value === 'apt_rent') deal = 'rent'; syncRe(); };
  syncRe();
  if (d.sub) $('rsub').value = d.sub;
  if (d.re) { $('area').value = d.re.area ?? ''; $('rooms').value = d.re.rooms ?? ''; $('floor').value = d.re.floor ?? ''; $('finish').value = d.re.finish || ''; }
  syncType();
  $('ft').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { type = b.dataset.t; syncType(); } };
  $('same').onchange = () => { $('wawrap').hidden = $('same').checked; };
  const drawImgs = () => {
    $('imgs').innerHTML = images.map((u, i) => `<div class="t"><img src="${esc(u)}" alt=""><button type="button" class="x" data-i="${i}" aria-label="حذف الصورة">&times;</button>${i === 0 ? '<span class="cv">الغلاف</span>' : ''}</div>`).join('') + Array.from({ length: uploading }, () => '<div class="t sk"></div>').join('');
  };
  drawImgs();
  $('imgs').onclick = e => { const b = e.target.closest('.x'); if (b) { images.splice(+b.dataset.i, 1); drawImgs(); } };
  const addFiles = files => {
    const room = 8 - images.length - uploading;
    files = files.filter(f => /^image\//.test(f.type) || !f.type);
    if (files.length > room) toast(`أقصى عدد 8 صور. هنرفع أول ${num(Math.max(room, 0))} بس`);
    for (const f of files.slice(0, Math.max(room, 0))) {
      uploading++; drawImgs();
      pending.push((async () => {
        try { const blob = await resizeImage(f); const r = await api('/api/upload', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob }); images.push(r.url); }
        catch (er) { toast(er.message); }
        uploading--; drawImgs();
      })());
    }
  };
  $('files').onchange = e => { const fl = [...e.target.files]; e.target.value = ''; addFiles(fl); };
  const dr = $('drop');
  ['dragenter', 'dragover'].forEach(ev => dr.addEventListener(ev, e => { e.preventDefault(); dr.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => dr.addEventListener(ev, e => { e.preventDefault(); dr.classList.remove('over'); }));
  dr.addEventListener('drop', e => addFiles([...e.dataTransfer.files]));
  $('f').addEventListener('input', e => { if (e.target.id) setErr(e.target.id); });
  $('f').addEventListener('change', e => { if (e.target.id) setErr(e.target.id); });
  const validate = s => {
    let ok = true; const bad = (k, m) => { setErr(k, m); ok = false; };
    if (s === 1) {
      setErr('title'); setErr('cat'); setErr('desc'); setErr('rsub'); setErr('area');
      if ($('title').value.trim().length < 5) bad('title', 'اكتب عنوان واضح، 5 حروف على الأقل');
      if (!$('cat').value) bad('cat', 'اختار القسم');
      if ($('cat').value === 'realestate') { if (!$('rsub').value) bad('rsub', 'اختار نوع العقار'); if (!deal) { bad('rsub', 'اختار تمليك أو إيجار'); } }
      if ($('desc').value.trim().length < 10) bad('desc', 'اكتب وصف من 10 حروف على الأقل');
    }
    if (s === 2) { setErr('gov'); if (!$('gov').value) bad('gov', 'اختار المحافظة'); }
    if (s === 3) {
      setErr('name'); setErr('phone'); setErr('wa');
      if ($('name').value.trim().length < 2) bad('name', 'اكتب اسمك');
      const p = phoneNorm($('phone').value);
      if (!p) bad('phone', 'رقم التليفون مطلوب'); else if (!phoneOk(p)) bad('phone', 'رقم التليفون غير صحيح. لازم 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015');
      if (!$('same').checked) { const w = phoneNorm($('wa').value); if (!phoneOk(w)) bad('wa', 'رقم الواتساب غير صحيح. لازم 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015'); }
    }
    if (!ok) { const f = document.querySelector('.fe:not(:empty)'); if (f) f.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return ok;
  };
  const show = () => {
    document.querySelectorAll('#f section').forEach(s => s.hidden = +s.dataset.s !== step);
    document.querySelectorAll('#steps div').forEach((x, i) => { x.className = i + 1 === step ? 'on' : i + 1 < step ? 'done' : ''; });
    $('prev').hidden = step === 1; $('next').hidden = step === 3; $('sub').hidden = step !== 3;
    window.scrollTo(0, 0);
  };
  $('next').onclick = () => { if (validate(step)) { step++; show(); } };
  $('prev').onclick = () => { step--; show(); };
  show();
  $('f').onsubmit = async e => {
    e.preventDefault();
    if (step !== 3) { $('next').click(); return; }
    $('msg').innerHTML = '';
    for (const s of [1, 2, 3]) if (!validate(s)) { step = s; show(); validate(s); return; }
    await Promise.all(pending);
    if (uploading) { $('msg').innerHTML = '<div class="err">استنى لحد ما الصور تخلص رفع</div>'; return; }
    const dg = v => en(v).replace(/[^\d.\-]/g, '');
    const phone = phoneNorm($('phone').value);
    const body = { type, title: $('title').value, desc: $('desc').value, price: en($('price').value).replace(/[^\d.]/g, ''), negotiable: $('neg').checked, cat: $('cat').value, gov: $('gov').value, city: $('city').value, name: $('name').value, phone, whatsapp: $('same').checked ? '' : phoneNorm($('wa').value), images };
    if ($('cat').value === 'realestate') { body.sub = $('rsub').value; body.deal = deal; body.re = { area: dg($('area').value), rooms: dg($('rooms').value), floor: dg($('floor').value), finish: $('finish').value }; }
    const btn = $('sub'); btn.disabled = true;
    try {
      if (ad) { await post(`/api/ads/${ad.id}/update`, { key: getKeys()[ad.id], ad: body }); toast('تم حفظ التعديلات'); location.hash = '#/mine'; }
      else { const r = await post('/api/ads', body); if (r.key) setKey(r.id, r.key); toast('تم نشر الإعلان'); location.hash = '#/ad/' + r.id; }
    } catch (er) { $('msg').innerHTML = `<div class="err">${esc(er.message)}</div>`; btn.disabled = false; }
  };
}

// ---------- my ads ----------
async function mine(q) {
  $app.innerHTML = `<h1 class="pt">إعلاناتي</h1>${skel(2)}`;
  if (q && q.get('claim') && USER) { try { const c = await post('/api/claim', { keys: getKeys() }); if (c.claimed) toast(`اتربط ${num(c.claimed)} إعلان بحسابك`); } catch (e) {} }
  const r = await post('/api/my', { keys: getKeys() });
  $app.innerHTML = `<h1 class="pt">إعلاناتي</h1>
  ${USER ? '' : `<div class="note"><b>الإعلانات دي محفوظة على الجهاز ده بس.</b> سجّل دخول بجوجل علشان تشوفها وتعدّلها من أي جهاز. <a href="/auth/google" style="text-decoration:underline;font-weight:700">الدخول بجوجل</a></div>`}
  ${r.ads.length ? r.ads.map(a => `<div class="row-ad" data-id="${a.id}"><a class="th" href="#/ad/${a.id}">${a.images[0] ? `<img src="${esc(a.images[0])}" alt="">` : ''}</a>
    <div class="in-"><div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:2px"><span class="badge ${a.type}">${a.type === 'want' ? 'مطلوب' : 'للبيع'}</span><span class="badge st">${STATUS[a.status]}</span>${a.sample ? '<span class="badge sample">مثال</span>' : ''}</div>
    <div class="ttl">${esc(a.title)}</div>${priceHtml(a)}
    <div class="meta" style="display:flex;align-items:center;gap:6px;margin-top:2px"><svg class="i" style="width:16px;height:16px" viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>${num(a.views || 0)} مشاهدة · ${num(a.uviews || 0)} مشاهد</div>
    <div class="acts"><a class="btn" href="#/ad/${a.id}">عرض</a><a class="btn" href="#/edit/${a.id}">تعديل</a>
    ${a.status === 'suspended' ? '' : `<button class="btn" data-act="${a.status === 'published' ? 'unpublished' : 'published'}">${a.status === 'published' ? 'إلغاء النشر' : 'نشر'}</button>`}
    ${['published', 'reserved'].includes(a.status) ? `<button class="btn" data-act="${a.status === 'reserved' ? 'published' : 'reserved'}">${a.status === 'reserved' ? 'إلغاء الحجز' : 'محجوز'}</button><button class="btn" data-act="sold">تم البيع</button>` : ''}
    <button class="btn btn-danger" data-act="del">حذف</button></div></div></div>`).join('') : empty(USER ? 'مفيش إعلانات على حسابك' : 'مفيش إعلانات على الجهاز ده', USER ? '' : 'لو نشرت إعلان من جهاز تاني، سجّل دخول بجوجل.', '<br><a class="btn btn-accent" href="#/new">أضف إعلان</a>')}`;
  $app.onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.closest('.row-ad').dataset.id, act = b.dataset.act, key = getKeys()[id];
    try {
      if (act === 'del') {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'تأكيد الحذف؟'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'حذف'; } }, 4000); return; }
        await post(`/api/ads/${id}/delete`, { key }); delKey(id); toast('تم حذف الإعلان');
      } else { await post(`/api/ads/${id}/status`, { key, status: act }); toast({ published: 'تم النشر', unpublished: 'تم إلغاء النشر', reserved: 'اتعلّم محجوز', sold: 'اتعلّم تم البيع' }[act]); }
      mine();
    } catch (er) { toast(er.message); }
  };
}

// ---------- static pages ----------
function staticPage(k) {
  const P = {
    about: ['عن سوقنا', `<p>سوقنا موقع إعلانات مجانية للبيع والشراء في مصر. تقدر تنشر إعلانك في دقايق، وتدوّر على عقارات وعربيات وموبايلات وأجهزة وخدمات وأكتر في 20 قسم.</p><h2>إزاي بنشتغل</h2><p>كل إعلان عليه اسم صاحبه ورقم تليفونه وزرار واتساب. التواصل والاتفاق والدفع بين البائع والمشتري مباشرة.</p><h2>مهم تعرفه</h2><p>سوقنا مش طرف في أي صفقة ومبيستلمش فلوس ومبياخدش عمولة. الموقع ما بيتحققش من رقم التليفون ولا من صحة الإعلانات، فاتأكد من السلعة وقابل البائع في مكان عام وماتدفعش مقدمًا لحد ما تعاين.</p>`],
    privacy: ['سياسة الخصوصية', `<p>آخر تحديث: ديسمبر 2026. سوقنا (suqna.onrender.com) موقع إعلانات مجانية. السياسة دي بتوضح إيه اللي بنجمعه وبنستخدمه ليه.</p><h2>البيانات اللي بنجمعها</h2><ul><li><b>بيانات الإعلان:</b> العنوان والوصف والسعر والصور والمحافظة، والاسم ورقم التليفون والواتساب اللي بتكتبهم بنفسك. البيانات دي بتظهر علنًا للزوار على صفحة الإعلان.</li><li><b>الدخول بجوجل (اختياري):</b> لو سجلت بجوجل بنستلم اسمك وإيميلك وصورة حسابك فقط. مبنشوفش باسورد جوجل ومبنوصلش لإيميلاتك أو ملفاتك.</li><li><b>مفتاح الجهاز:</b> لما تنشر إعلان من غير تسجيل، بنحفظ مفتاح سري في متصفحك علشان تعدّل إعلانك من نفس الجهاز.</li></ul><h2>إزاي بنستخدم البيانات</h2><p>لعرض إعلاناتك، ولتمكينك من تعديلها وحذفها، ولتسجيل دخولك، ولمنع الإساءة. مبنبيعش بياناتك ومبنستخدمش إعلانات تتبع.</p><h2>الكوكيز</h2><p>بنستخدم كوكي واحد ضروري لحفظ جلسة الدخول بجوجل. مفيش كوكيز دعاية.</p><h2>الاستضافة والحفظ</h2><p>البيانات محفوظة عند مزودي استضافة سحابية (Render وNeon). بنحتفظ بالإعلان لحد ما تحذفه أو تحذفه الإدارة.</p><h2>التواصل</h2><p>للاستفسار عن الخصوصية أو لحذف بياناتك: abokremmostafah@gmail.com</p><h2>حقوقك</h2><p>تقدر تحذف أي إعلان بتاعك في أي وقت من صفحة إعلاناتي. لو عايز تحذف حسابك وبياناتك كلها، اتواصل مع إدارة الموقع.</p><h2>أرقام التليفون</h2><p>أي رقم بتكتبه في إعلان بيبقى ظاهر للكل. ماتكتبش بيانات مش عايزها تظهر.</p>`],
    terms: ['شروط الاستخدام', `<p>باستخدامك سوقنا انت موافق على الشروط دي.</p><h2>الخدمة</h2><p>سوقنا منصة مجانية لعرض الإعلانات. الموقع مش طرف في الصفقة بين البائع والمشتري ومش مسؤول عن جودة السلعة أو صحة الإعلان أو تنفيذ الاتفاق، ومبيستلمش فلوس.</p><h2>مسؤولية المعلن</h2><ul><li>تكتب بيانات صحيحة وتملك اللي بتعرضه.</li><li>تكتب رقم تليفونك الحقيقي.</li><li>ممنوع نشر أي حاجة مخالفة للقانون المصري، أو مسروقة، أو مزيفة، أو مخدرات أو أسلحة، أو محتوى مسيء أو مضلل.</li><li>ممنوع تكرار نفس الإعلان أو الإعلانات الوهمية والاحتيال.</li></ul><h2>التعامل بين الناس</h2><p>اتأكد من السلعة وقابل الطرف التاني في مكان عام، وماتحوّلش فلوس قبل المعاينة.</p><h2>حق الإدارة</h2><p>للإدارة حق حذف أي إعلان أو إيقاف أي مستخدم يخالف الشروط من غير إنذار.</p><h2>التعديل</h2><p>ممكن نعدل الشروط، واستمرارك في الاستخدام معناه الموافقة على النسخة الجديدة.</p>`]
  };
  const [t, h] = P[k]; document.title = t + ' - سوقنا';
  $app.innerHTML = `<div class="crumb"><a href="#/">الرئيسية</a> / ${t}</div><div class="formw" style="max-width:800px;margin:0"><h1 class="pt">${t}</h1><div class="panel prose">${h}</div></div>`;
}

(async () => {
  try { USER = (await api('/api/me')).user; } catch (e) {}
  updateNav(); route();
})();
