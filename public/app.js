'use strict';
const $app = document.getElementById('app');
let CFG = { categories: [], govs: [] };
const ME_KEY = 'souqna.me';
const getMe = () => { try { return JSON.parse(localStorage.getItem(ME_KEY)) } catch (e) { return null } };
const setMe = v => { try { v ? localStorage.setItem(ME_KEY, JSON.stringify(v)) : localStorage.removeItem(ME_KEY) } catch (e) {} };

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('ar-EG');
const num = n => nf.format(n);
const catName = id => (CFG.categories.find(c => c.id === id) || {}).name || '';
const STATUS = { published: 'منشور', unpublished: 'غير منشور', suspended: 'موقوف من الإدارة', deleted: 'محذوف', reserved: 'محجوز', sold: 'تم البيع' };
const subName = (cid, sid) => { const c = CFG.categories.find(c => c.id === cid); const x = c && c.subs && c.subs.find(x => x.id === sid); return x ? x.name : ''; };
function reLine(a) { if (!a.re) return ''; const r = a.re; return [r.area ? num(r.area) + ' م²' : '', r.rooms != null ? num(r.rooms) + ' غرف' : '', r.floor != null ? 'الدور ' + num(r.floor) : ''].filter(Boolean).join(' - '); }
const dealBadge = a => a.deal ? `<span class="badge deal">${a.deal === 'own' ? 'تمليك' : 'إيجار'}</span>` : '';
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const i = document.createElement('input'); i.value = t; document.body.appendChild(i); i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} i.remove(); return ok; } }

function priceHtml(a, big) {
  if (a.type === 'want') {
    return a.price == null ? `<span class="price">ميزانية مفتوحة</span>` : `<span class="price"><small>الميزانية </small>${num(a.price)} <small>ج.م</small></span>`;
  }
  if (a.price == null) return `<span class="price">${a.negotiable ? 'السعر بالتفاهم' : 'اتصل لمعرفة السعر'}</span>`;
  return `<span class="price">${num(a.price)} <small>ج.م${a.negotiable ? ' - قابل للتفاوض' : ''}</small></span>`;
}
function ago(t) {
  const s = Math.max(1, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return 'الآن';
  const m = Math.floor(s / 60); if (m < 60) return m === 1 ? 'من دقيقة' : m === 2 ? 'من دقيقتين' : m <= 10 ? `من ${num(m)} دقائق` : `من ${num(m)} دقيقة`;
  const h = Math.floor(m / 60); if (h < 24) return h === 1 ? 'من ساعة' : h === 2 ? 'من ساعتين' : h <= 10 ? `من ${num(h)} ساعات` : `من ${num(h)} ساعة`;
  const d = Math.floor(h / 24); if (d < 30) return d === 1 ? 'من يوم' : d === 2 ? 'من يومين' : d <= 10 ? `من ${num(d)} أيام` : `من ${num(d)} يوم`;
  return new Date(t).toLocaleDateString('ar-EG');
}
const fullDate = t => new Date(t).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2800); }

async function api(path, opts) {
  let r;
  try { r = await fetch(path, opts); } catch (e) { throw new Error('مفيش اتصال بالإنترنت أو السيرفر مش متاح'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'حصل خطأ');
  return j;
}
const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

function card(a) {
  const img = a.images && a.images[0];
  return `<a class="card" href="#/ad/${a.id}">
    <div class="ph">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : `<div class="noimg">${esc(catName(a.cat))}<br>بدون صورة</div>`}
      <div class="tags"><span class="badge ${a.type}">${a.type === 'want' ? 'مطلوب' : 'للبيع'}</span>${dealBadge(a)}${a.reserved ? '<span class="badge st">محجوز</span>' : ''}${a.sample ? '<span class="badge sample">مثال</span>' : ''}</div></div>
    <div class="bd">${priceHtml(a)}<div class="ttl">${esc(a.title)}</div>${a.re ? `<div class="meta">${reLine(a)}</div>` : ''}
    <div class="meta">${esc(a.gov)}${a.city ? ' - ' + esc(a.city) : ''}</div><div class="meta">${ago(a.createdAt)}</div></div></a>`;
}

// ---------- routing ----------
function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [p, qs] = h.split('?');
  return { parts: p.split('/').filter(Boolean), q: new URLSearchParams(qs || '') };
}
async function route() {
  window.scrollTo(0, 0);
  const { parts, q } = parseHash();
  try {
    if (!CFG.categories.length) CFG = await api('/api/config');
    if (!parts.length) return await home(q);
    if (parts[0] === 'ad') return await adPage(parts[1]);
    if (parts[0] === 'new') return await form(null);
    if (parts[0] === 'edit') return await form(parts[1]);
    if (parts[0] === 'mine') return await mine();
    if (parts[0] === 'about') { $app.innerHTML = `<h1>عن سوقنا</h1><div class="panel"><p style="margin-top:0">سوقنا موقع إعلانات مجانية للبيع والشراء. التعامل بين البائع والمشتري مباشرة: كل إعلان عليه رقم صاحبه وزرار واتساب.</p><p>الموقع مش طرف في الصفقة ومش بيستلم فلوس. اتأكد من السلعة وقابل البائع في مكان عام قبل ما تدفع.</p><p><b>ملحوظة:</b> الموقع شغال على استضافة مجانية. لو محدش فتحه من حوالي ١٥ دقيقة بيدخل في سكون، وأول فتح بعده ممكن ياخد حوالي دقيقة. الإعلانات محفوظة ومبتضيعش.</p></div>`; return; }
    if (parts[0] === 'login') return await loginPage(q);
    $app.innerHTML = `<div class="empty"><b>الصفحة مش موجودة</b><a class="btn" href="#/">الرئيسية</a></div>`;
  } catch (e) {
    $app.innerHTML = `<div class="err">${esc(e.message)}</div><a class="btn" href="#/">الرئيسية</a>`;
  }
}
window.addEventListener('hashchange', route);

// ---------- home ----------
let showFilters = false;
async function home(q) {
  const st = { sub: q.get('sub') || '', deal: q.get('deal') || '', q: q.get('q') || '', cat: q.get('cat') || '', gov: q.get('gov') || '', type: q.get('type') || '', min: q.get('min') || '', max: q.get('max') || '', sort: q.get('sort') || 'new' };
  const go = patch => { if ('cat' in patch) { patch.sub = ''; patch.deal = ''; } const n = { ...st, ...patch }; const p = new URLSearchParams(); for (const k in n) if (n[k] && !(k === 'sort' && n[k] === 'new')) p.set(k, n[k]); location.hash = '#/' + (p.toString() ? '?' + p : ''); };
  const hasF = st.gov || st.min || st.max || st.sort !== 'new';
  $app.innerHTML = `
    <div class="banner">إعلانات مجانية. التعامل بين البائع والمشتري مباشرة.</div>
    <form class="search" id="sf" role="search"><input name="q" type="search" value="${esc(st.q)}" placeholder="دوّر على أي حاجة..." aria-label="بحث"><button class="btn btn-ink" type="submit">بحث</button></form>
    <div class="cats" id="cats"><button class="chip ${st.cat ? '' : 'on'}" data-c="">الكل</button>${CFG.categories.map(c => `<button class="chip ${st.cat === c.id ? 'on' : ''}" data-c="${c.id}">${esc(c.name)}</button>`).join('')}</div>
    ${st.cat === 'realestate' ? `<div class="cats" id="subs" style="padding-top:0"><button class="chip ${st.sub ? '' : 'on'}" data-s="">كل العقارات</button>${(CFG.categories.find(c => c.id === 'realestate').subs).map(x => `<button class="chip ${st.sub === x.id ? 'on' : ''}" data-s="${x.id}">${x.name}</button>`).join('')}</div>
    <div class="seg" id="dl" style="margin-bottom:8px"><button data-d="" class="${st.deal ? '' : 'on'}" style="flex:1">تمليك وإيجار</button><button data-d="own" class="${st.deal === 'own' ? 'on' : ''}" style="flex:1">تمليك (بيع)</button><button data-d="rent" class="${st.deal === 'rent' ? 'on' : ''}" style="flex:1">إيجار</button></div>` : ''}
    <div class="bar"><div class="seg" id="tp"><button data-t="" class="${st.type ? '' : 'on'}">الكل</button><button data-t="sell" class="${st.type === 'sell' ? 'on' : ''}">للبيع</button><button data-t="want" class="${st.type === 'want' ? 'on' : ''}">مطلوب</button></div>
      <button class="btn btn-sm" id="ftog" aria-expanded="${showFilters}">فلترة وترتيب${hasF ? ' (مفعّلة)' : ''}</button></div>
    ${showFilters ? `<div class="filters" id="fp">
      <div class="full"><label class="f" for="fg">المحافظة</label><select class="in" id="fg"><option value="">كل المحافظات</option>${CFG.govs.map(g => `<option ${st.gov === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
      <div><label class="f" for="fmin">أقل سعر</label><input class="in" id="fmin" inputmode="numeric" placeholder="0" value="${esc(st.min)}"></div>
      <div><label class="f" for="fmax">أعلى سعر</label><input class="in" id="fmax" inputmode="numeric" placeholder="بدون حد" value="${esc(st.max)}"></div>
      <div class="full"><label class="f" for="fs">الترتيب</label><select class="in" id="fs"><option value="new" ${st.sort === 'new' ? 'selected' : ''}>الأحدث</option><option value="cheap" ${st.sort === 'cheap' ? 'selected' : ''}>الأرخص</option><option value="exp" ${st.sort === 'exp' ? 'selected' : ''}>الأغلى</option></select></div>
      <button class="btn btn-ink full" id="fok">تطبيق</button><button class="btn full" id="fclr">مسح الفلاتر</button></div>` : ''}
    <div id="res"><div class="loading">جاري التحميل...</div></div>`;
  document.getElementById('sf').onsubmit = e => { e.preventDefault(); go({ q: e.target.q.value.trim() }); };
  document.getElementById('cats').onclick = e => { const b = e.target.closest('[data-c]'); if (b) go({ cat: b.dataset.c }); };
  if (st.cat === 'realestate') {
    document.getElementById('subs').onclick = e => { const b = e.target.closest('[data-s]'); if (b) go({ sub: b.dataset.s }); };
    document.getElementById('dl').onclick = e => { const b = e.target.closest('[data-d]'); if (b) go({ deal: b.dataset.d }); };
  }
  document.getElementById('tp').onclick = e => { const b = e.target.closest('[data-t]'); if (b) go({ type: b.dataset.t }); };
  document.getElementById('ftog').onclick = () => { showFilters = !showFilters; home(q); };
  if (showFilters) {
    const digits = v => v.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
    document.getElementById('fok').onclick = () => go({ gov: fg.value, min: digits(fmin.value), max: digits(fmax.value), sort: fs.value });
    document.getElementById('fclr').onclick = () => go({ gov: '', min: '', max: '', sort: 'new' });
  }
  const p = new URLSearchParams(); for (const k of ['q', 'cat', 'sub', 'deal', 'gov', 'type', 'min', 'max', 'sort']) if (st[k]) p.set(k, st[k]);
  const { total, ads } = await api('/api/ads?' + p);
  const searching = st.q || st.cat || st.sub || st.deal || st.gov || st.type || st.min || st.max;
  document.getElementById('res').innerHTML = ads.length
    ? `<div class="count" style="margin-bottom:8px">${searching ? `${num(total)} نتيجة` : 'أحدث الإعلانات'}</div><div class="grid">${ads.map(card).join('')}</div>`
    : `<div class="empty"><b>مفيش نتايج</b>${searching ? 'جرّب تغيّر البحث أو الفلاتر.' : 'لسه مفيش إعلانات. كن أول واحد يضيف.'}<br><br><a class="btn btn-accent" href="#/new">أضف إعلان</a></div>`;
}

// ---------- ad page ----------
async function adPage(id) {
  const a = await api('/api/ads/' + encodeURIComponent(id));
  const imgs = a.images || [];
  const gal = imgs.length
    ? `<div class="gal-w"><div class="gal" id="gal">${imgs.map((u, i) => `<div><img src="${esc(u)}" alt="${esc(a.title)} - صورة ${i + 1}" ${i ? 'loading="lazy"' : ''}></div>`).join('')}</div>${imgs.length > 1 ? `<span class="gcount" id="gc">١ / ${num(imgs.length)}</span><button class="gnav r" id="gp" aria-label="السابقة">&rsaquo;</button><button class="gnav l" id="gn" aria-label="التالية">&lsaquo;</button>` : ''}</div>`
    : `<div class="gal-w"><div class="noimg" style="aspect-ratio:4/3">بدون صور</div></div>`;
  const isW = a.type === 'want';
  const me = getMe();
  document.title = a.title + ' - سوقنا';
  const cta = a.sold ? `<div class="note" style="margin:0"><b>تم البيع.</b> الإعلان ده اتباع.</div>`
    : `${a.reserved ? '<div class="note" style="margin:0 0 8px"><b>محجوز.</b> الإعلان ده محجوز لمشتري، ممكن يتاح تاني.</div>' : ''}<div class="cta"><a class="btn btn-wa" id="bwa" href="https://wa.me/20${esc(String(a.whatsapp || a.phone).slice(1))}?text=${encodeURIComponent('السلام عليكم، بخصوص إعلانك "' + a.title + '" على سوقنا')}" target="_blank" rel="noopener">واتساب</a><a class="btn btn-ink" id="btel" href="tel:+20${esc(String(a.phone).slice(1))}">اتصل</a></div>`;
  const kv = [['القسم', catName(a.cat) + (a.sub ? ' - ' + subName(a.cat, a.sub) : '')]];
  if (a.deal) kv.push(['النوع', a.deal === 'own' ? 'تمليك (بيع)' : 'إيجار']);
  if (a.re) { kv.push(['المساحة', num(a.re.area) + ' م²']); if (a.re.rooms != null) kv.push(['عدد الغرف', num(a.re.rooms)]); if (a.re.floor != null) kv.push(['الدور', num(a.re.floor)]); if (a.re.finish) kv.push(['التشطيب', a.re.finish]); }
  kv.push(['المكان', a.gov + (a.city ? ' - ' + a.city : '')], ['التاريخ', fullDate(a.createdAt)], ['المشاهدات', num(a.views)]);
  $app.innerHTML = `<a class="back" href="javascript:history.length>1?history.back():location.hash='#/'">&rarr; رجوع</a>
  <div class="detail"><div>${gal}</div>
  <div><div class="panel">
    <div style="display:flex;gap:6px;margin-bottom:6px;flex-wrap:wrap"><span class="badge ${a.type}">${isW ? 'مطلوب' : 'للبيع'}</span>${dealBadge(a)}${a.reserved ? '<span class="badge st">محجوز</span>' : ''}${a.sold ? '<span class="badge st">تم البيع</span>' : ''}${a.sample ? '<span class="badge sample">إعلان تجريبي</span>' : ''}</div>
    <h1 style="margin:0 0 6px">${esc(a.title)}</h1>
    <div class="big">${priceHtml(a)}</div>
    <dl class="kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
  </div>
  <div class="panel" style="margin-top:12px"><b>${isW ? 'تفاصيل الطلب' : 'الوصف'}</b><p class="desc" style="margin:6px 0 0">${esc(a.desc)}</p></div>
  <div class="panel" style="margin-top:12px"><b>${isW ? 'صاحب الطلب' : 'البائع'}</b>
    <dl class="kv"><dt>الاسم</dt><dd>${esc(a.name)}</dd><dt>التليفون</dt><dd dir="ltr" style="text-align:right">${esc(a.phone)}</dd>${a.whatsapp && a.whatsapp !== a.phone ? `<dt>واتساب</dt><dd dir="ltr" style="text-align:right">${esc(a.whatsapp)}</dd>` : ''}</dl>
    <div class="hint">التعامل مباشر مع صاحب الإعلان. الموقع مش طرف في الصفقة.</div>
  </div>
  <div class="cta-fixed" id="ctaw">${cta}</div>
  </div></div>`;
  const g = document.getElementById('gal');
  if (g && imgs.length > 1) {
    const upd = () => { const i = Math.min(imgs.length - 1, Math.round(Math.abs(g.scrollLeft) / g.clientWidth)); document.getElementById('gc').textContent = `${num(i + 1)} / ${num(imgs.length)}`; };
    g.addEventListener('scroll', upd, { passive: true });
    const step = d => g.scrollBy({ left: d * g.clientWidth * (getComputedStyle(g).direction === 'rtl' ? -1 : 1), behavior: 'smooth' });
    document.getElementById('gp').onclick = () => step(-1);
    document.getElementById('gn').onclick = () => step(1);
  }
}

// ---------- login / register ----------
async function loginPage(q) {
  const next = q.get('next') || '#/';
  let mode = q.get('mode') === 'reg' ? 'reg' : 'in';
  const draw = (msg) => {
    $app.innerHTML = `<h1>${mode === 'in' ? 'دخول' : 'حساب جديد'}</h1>
    <div class="seg" style="margin-bottom:12px"><button data-m="in" class="${mode === 'in' ? 'on' : ''}" style="flex:1">عندي حساب</button><button data-m="reg" class="${mode === 'reg' ? 'on' : ''}" style="flex:1">حساب جديد</button></div>
    <form id="lf" class="panel">${mode === 'reg' ? `<div class="field"><label class="f" for="nm">الاسم</label><input class="in" id="nm" maxlength="50" autocomplete="name"></div>` : ''}
    <div class="field"><label class="f" for="p">رقم التليفون</label><input class="in" id="p" type="tel" inputmode="tel" dir="ltr" style="text-align:right" placeholder="01012345678" autocomplete="tel"></div>
    <div class="field"><label class="f" for="n">الرقم السري ${mode === 'reg' ? '(٤ إلى ٨ أرقام)' : ''}</label><input class="in" id="n" type="password" inputmode="numeric" maxlength="8" autocomplete="${mode === 'reg' ? 'new-password' : 'current-password'}"></div>
    ${mode === 'reg' ? '<div class="hint" style="margin-bottom:10px">التسجيل بالرقم والرقم السري بس. الموقع مبيبعتش كود تحقق على الموبايل، فاكتب رقمك الصحيح. مفيش طريقة نسترجع بيها الرقم السري، احفظه.</div>' : ''}
    <div id="m">${msg ? `<div class="err">${esc(msg)}</div>` : ''}</div>
    <button class="btn btn-ink" style="width:100%" type="submit">${mode === 'in' ? 'دخول' : 'إنشاء الحساب'}</button></form>`;
    document.querySelector('.seg').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; draw(); } };
    document.getElementById('lf').onsubmit = async e => {
      e.preventDefault();
      const phone = normalizePhone(document.getElementById('p').value), pin = normalizePin(document.getElementById('n').value);
      try {
        const r = mode === 'reg' ? await post('/api/register', { name: document.getElementById('nm').value, phone, pin }) : await post('/api/login', { phone, pin });
        setMe({ phone, pin, name: r.name }); updateNav(); location.hash = next;
      } catch (er) { draw(er.message); }
    };
  };
  draw();
}

// ---------- form ----------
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
async function form(editId) {
  const me = getMe();
  let ad = null;
  if (editId) {
    if (!me) { location.hash = '#/mine'; return; }
    const r = await post('/api/my', me);
    ad = r.ads.find(x => x.id === editId);
    if (!ad) throw new Error('الإعلان مش موجود أو مش بتاعك');
  }
  const d = ad || { type: 'sell', title: '', desc: '', price: '', negotiable: false, cat: '', gov: '', city: '', name: '', phone: me ? me.phone : '', whatsapp: '', images: [] };
  let images = [...(d.images || [])];
  let uploading = 0, type = d.type;
  const sameWa = !d.whatsapp || d.whatsapp === d.phone;
  $app.innerHTML = `<a class="back" href="javascript:history.back()">&rarr; رجوع</a><h1>${ad ? 'تعديل الإعلان' : 'أضف إعلان'}</h1>
  <form id="f" novalidate>
    <div class="field"><div class="seg" id="ft"><button type="button" data-t="sell">عندي حاجة للبيع</button><button type="button" data-t="want">عايز أشتري</button></div></div>
    <div class="field"><label class="f" for="title">العنوان</label><input class="in" id="title" maxlength="90" value="${esc(d.title)}" placeholder="مثال: آيفون ١٣ بحالة جيدة"></div>
    <div class="field"><label class="f" for="desc">الوصف</label><textarea class="in" id="desc" maxlength="3000" placeholder="اكتب التفاصيل: الحالة، المواصفات، طريقة الاستلام...">${esc(d.desc)}</textarea></div>
    <div class="field"><label class="f" for="price" id="plabel">السعر (جنيه)</label><input class="in" id="price" inputmode="numeric" value="${d.price == null ? '' : d.price}" placeholder="اتركه فاضي لو مش عايز تكتب سعر"><label class="chk"><input type="checkbox" id="neg" ${d.negotiable ? 'checked' : ''}><span id="neglabel">قابل للتفاوض</span></label></div>
    <div class="field"><label class="f" for="cat">القسم</label><select class="in" id="cat"><option value="">اختار القسم</option>${CFG.categories.map(c => `<option value="${c.id}" ${d.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
    <div id="rewrap" hidden>
      <div class="field"><label class="f" for="rsub">نوع العقار</label><select class="in" id="rsub"><option value="">اختار النوع</option></select></div>
      <div class="field"><div class="seg" id="dealseg"><button type="button" data-d="own">تمليك (بيع)</button><button type="button" data-d="rent">إيجار</button></div></div>
      <div class="field"><label class="f" for="area">المساحة (متر مربع)</label><input class="in" id="area" inputmode="numeric"></div>
      <div class="field" style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="f" for="rooms">عدد الغرف</label><input class="in" id="rooms" inputmode="numeric"></div><div><label class="f" for="floor">الدور</label><input class="in" id="floor" inputmode="numeric"></div></div>
      <div class="field"><label class="f" for="finish">التشطيب</label><select class="in" id="finish"><option value="">غير محدد</option>${(CFG.finish || []).map(x => `<option>${x}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label class="f" for="gov">المحافظة / المنطقة</label><select class="in" id="gov"><option value="">اختار المحافظة</option>${CFG.govs.map(g => `<option ${d.gov === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
    <div class="field"><label class="f" for="city">المدينة / المنطقة (اختياري)</label><input class="in" id="city" maxlength="60" value="${esc(d.city)}"></div>
    <div class="field"><label class="f">الصور (حتى ٨)</label><label class="btn" for="files" style="width:100%">اختار صور من الموبايل</label><input type="file" id="files" accept="image/*" multiple style="position:absolute;opacity:0;width:1px;height:1px"><div class="hint">تقدر تختار أكتر من صورة. أول صورة هي صورة الغلاف.</div><div class="imgs" id="imgs"></div></div>
    <div class="field"><label class="f" for="name">اسمك</label><input class="in" id="name" maxlength="50" value="${esc(d.name)}" autocomplete="name"></div>
    <div class="field"><label class="f" for="phone">رقم التليفون</label><input class="in" id="phone" type="tel" inputmode="tel" dir="ltr" style="text-align:right" value="${esc(d.phone)}" placeholder="01012345678" autocomplete="tel" ${ad ? 'readonly' : ''}>${ad ? '<div class="hint">رقم التليفون مرتبط بحسابك ومينفعش يتغير.</div>' : ''}</div>
    <div class="field"><label class="chk"><input type="checkbox" id="same" ${sameWa ? 'checked' : ''}><span>رقم الواتساب هو نفس رقم التليفون</span></label><div id="wawrap" ${sameWa ? 'hidden' : ''}><label class="f" for="wa">رقم الواتساب</label><input class="in" id="wa" type="tel" inputmode="tel" dir="ltr" style="text-align:right" value="${esc(sameWa ? '' : d.whatsapp)}" placeholder="01012345678"></div></div>
    ${ad ? '' : `<div class="field"><label class="f" for="pin">رقم سري (٤ إلى ٨ أرقام)</label><input class="in" id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password" value="${me ? esc(me.pin) : ''}"><div class="hint">مفيش تسجيل حساب. الرقم السري ده بيحمي إعلاناتك، وهتحتاجه مع رقم تليفونك علشان تعدّل أو تمسح من أي جهاز. اكتبه في مكان آمن، مفيش طريقة نسترجعه بيها.</div></div>`}
    <div id="msg"></div>
    <button class="btn btn-accent" style="width:100%" id="sub" type="submit">${ad ? 'حفظ التعديلات' : 'انشر الإعلان'}</button>
  </form>`;
  const $ = id => document.getElementById(id);
  const syncType = () => {
    document.querySelectorAll('#ft button').forEach(b => b.classList.toggle('on', b.dataset.t === type));
    $('plabel').textContent = type === 'want' ? 'الميزانية المتوقعة (جنيه)' : 'السعر (جنيه)';
    $('neglabel').textContent = type === 'want' ? 'الميزانية قابلة للزيادة' : 'قابل للتفاوض';
  };
  let deal = d.deal || '';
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
  let pending = [];
  const drawImgs = () => {
    $('imgs').innerHTML = images.map((u, i) => `<div class="t"><img src="${esc(u)}" alt=""><button type="button" class="x" data-i="${i}" aria-label="حذف الصورة">&times;</button>${i === 0 ? '<span class="cv">الغلاف</span>' : ''}</div>`).join('') + Array.from({ length: uploading }, () => '<div class="t ld">جاري الرفع</div>').join('');
  };
  drawImgs();
  $('imgs').onclick = e => { const b = e.target.closest('.x'); if (b) { images.splice(+b.dataset.i, 1); drawImgs(); } };
  $('files').onchange = async e => {
    const files = [...e.target.files]; e.target.value = '';
    const room = 8 - images.length - uploading;
    if (files.length > room) toast(`أقصى عدد ٨ صور. هنرفع أول ${num(Math.max(room, 0))} بس`);
    for (const f of files.slice(0, Math.max(room, 0))) {
      uploading++; drawImgs();
      const p = (async () => {
        try {
          const blob = await resizeImage(f);
          const r = await api('/api/upload', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
          images.push(r.url);
        } catch (er) { toast(er.message); }
        uploading--; drawImgs();
      })();
      pending.push(p);
    }
  };
  $('f').onsubmit = async e => {
    e.preventDefault();
    $('msg').innerHTML = '';
    const show = m => { $('msg').innerHTML = `<div class="err">${esc(m)}</div>`; $('msg').scrollIntoView({ block: 'center' }); };
    await Promise.all(pending);
    if (uploading) return show('استنى لحد ما الصور تخلص رفع');
    const body = { type, title: $('title').value, desc: $('desc').value, price: $('price').value.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[^\d.]/g, ''), negotiable: $('neg').checked, cat: $('cat').value, gov: $('gov').value, city: $('city').value, name: $('name').value, phone: $('phone').value, whatsapp: $('same').checked ? '' : $('wa').value, images };
    if ($('cat').value === 'realestate') { const dg = v => v.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[^\d.\-]/g, ''); body.sub = $('rsub').value; body.deal = deal; body.re = { area: dg($('area').value), rooms: dg($('rooms').value), floor: dg($('floor').value), finish: $('finish').value }; }
    const btn = $('sub'); btn.disabled = true;
    try {
      if (ad) {
        await post(`/api/ads/${ad.id}/update`, { ...me, ad: body });
        toast('تم حفظ التعديلات'); location.hash = '#/mine';
      } else {
        body.pin = $('pin').value;
        const r = await post('/api/ads', body);
        setMe({ phone: r.phone, pin: body.pin.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)), name: r.name }); updateNav();
        toast('تم نشر الإعلان'); location.hash = '#/ad/' + r.id;
      }
    } catch (er) { show(er.message); btn.disabled = false; }
  };
}

// ---------- my ads ----------
async function mine(loginErr) {
  const me = getMe();
  if (!me) { location.hash = '#/login?next=' + encodeURIComponent('#/mine'); return; }
  let r;
  try { r = await post('/api/my', me); } catch (er) { setMe(null); updateNav(); location.hash = '#/login'; return; }
  $app.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><h1 style="margin:0">إعلاناتي</h1><button class="btn btn-sm" id="lo">خروج</button></div>
  <div class="count" dir="ltr" style="text-align:right;margin:4px 0 12px">${esc(me.phone)}</div>
  ${r.ads.length ? r.ads.map(a => `<div class="row-ad" data-id="${a.id}"><a class="th" href="#/ad/${a.id}">${a.images[0] ? `<img src="${esc(a.images[0])}" alt="">` : ''}</a>
    <div class="in-"><div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:2px"><span class="badge ${a.type}">${a.type === 'want' ? 'مطلوب' : 'للبيع'}</span><span class="badge st">${STATUS[a.status]}</span>${a.sample ? '<span class="badge sample">مثال</span>' : ''}</div>
    <div class="ttl">${esc(a.title)}</div>${priceHtml(a)}
    <div class="acts"><a class="btn" href="#/ad/${a.id}">عرض</a><a class="btn" href="#/edit/${a.id}">تعديل</a>
    ${a.status === 'suspended' ? '' : `<button class="btn" data-act="${a.status === 'published' ? 'unpublished' : 'published'}">${a.status === 'published' ? 'إلغاء النشر' : 'نشر'}</button>`}
    ${['published', 'reserved'].includes(a.status) ? `<button class="btn" data-act="${a.status === 'reserved' ? 'published' : 'reserved'}">${a.status === 'reserved' ? 'إلغاء الحجز' : 'محجوز'}</button><button class="btn" data-act="sold">تم البيع</button>` : ''}
    <button class="btn btn-danger" data-act="del">حذف</button></div></div></div>`).join('') : `<div class="empty"><b>مفيش إعلانات</b><a class="btn btn-accent" href="#/new">أضف إعلان</a></div>`}`;
  document.getElementById('lo').onclick = () => { setMe(null); updateNav(); location.hash = '#/'; };
  $app.onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.closest('.row-ad').dataset.id, act = b.dataset.act;
    try {
      if (act === 'del') {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'تأكيد الحذف؟'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'حذف'; } }, 4000); return; }
        await post(`/api/ads/${id}/delete`, me); toast('تم حذف الإعلان');
      } else { await post(`/api/ads/${id}/status`, { ...me, status: act }); toast({ published: 'تم النشر', unpublished: 'تم إلغاء النشر', reserved: 'اتعلّم محجوز', sold: 'اتعلّم تم البيع' }[act]); }
      mine();
    } catch (er) { toast(er.message); }
  };
}
const normalizePhone = p => { p = String(p).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s\-+]/g, ''); if (p.startsWith('0020')) p = '0' + p.slice(4); else if (p.startsWith('20') && p.length === 12) p = '0' + p.slice(2); return p; };
const normalizePin = p => String(p).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

function updateNav() {
  const me = getMe();
  document.querySelector('.nav').innerHTML = me
    ? `<a href="#/mine">إعلاناتي</a><a href="#/new" class="btn btn-sm btn-accent">أضف إعلان</a>`
    : `<a href="#/login">دخول</a><a href="#/new" class="btn btn-sm btn-accent">أضف إعلان</a>`;
}
updateNav();
route();
