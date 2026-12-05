'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA = path.join(ROOT, 'data');
const IMG = path.join(DATA, 'img');
const PROOF = path.join(DATA, 'proof');
const DB_FILE = path.join(DATA, 'db.json');
const PW_FILE = path.join(DATA, 'admin-password.txt');
fs.mkdirSync(IMG, { recursive: true });
fs.mkdirSync(path.join(DATA, 'proof'), { recursive: true });

const GOVS = ['القاهرة','الجيزة','الإسكندرية','القليوبية','الشرقية','الدقهلية','البحيرة','المنوفية','الغربية','كفر الشيخ','دمياط','بورسعيد','الإسماعيلية','السويس','شمال سيناء','جنوب سيناء','الفيوم','بني سويف','المنيا','أسيوط','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر','الوادي الجديد','مطروح'];
const uid = (n = 6) => crypto.randomBytes(n).toString('hex');
const now = () => Date.now();

if (!process.env.ADMIN_PASSWORD && !fs.existsSync(PW_FILE)) fs.writeFileSync(PW_FILE, uid(5) + '\n');
const DATABASE_URL = process.env.DATABASE_URL || '';
let pool = null;
const blobCache = new Map();
const MIMES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
async function pgInit() {
  const { Pool } = require('pg');
  pool = new Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 4 });
  await pool.query('create table if not exists kv(k text primary key, v text not null)');
  await pool.query('create table if not exists blobs(name text primary key, kind text, mime text, data bytea)');
  const r = await pool.query("select v from kv where k='db'");
  return r.rows[0] ? r.rows[0].v : null;
}
async function putBlob(kind, name, buf) {
  if (pool) { await pool.query('insert into blobs(name,kind,mime,data) values($1,$2,$3,$4) on conflict (name) do nothing', [name, kind, MIMES[name.split('.').pop()], buf]); return; }
  fs.writeFileSync(path.join(kind === 'proof' ? PROOF : IMG, name), buf);
}
async function getBlob(kind, name) {
  name = path.basename(name);
  if (pool) {
    const key = kind + ':' + name;
    if (blobCache.has(key)) return blobCache.get(key);
    const r = await pool.query('select data from blobs where name=$1 and kind=$2', [name, kind]);
    if (!r.rows[0]) return null;
    if (blobCache.size > 60) blobCache.delete(blobCache.keys().next().value);
    blobCache.set(key, r.rows[0].data); return r.rows[0].data;
  }
  const f = path.join(kind === 'proof' ? PROOF : IMG, name);
  return fs.existsSync(f) ? fs.readFileSync(f) : null;
}

let db;
const CATS = [
  { id: 'phones', name: 'موبايلات وتابلت' }, { id: 'computers', name: 'كمبيوتر ولابتوب' }, { id: 'electronics', name: 'إلكترونيات وأجهزة' },
  { id: 'cars', name: 'سيارات ومركبات' }, { id: 'motorcycles', name: 'موتوسيكلات' },
  { id: 'realestate', name: 'عقارات وأراضي', subs: [
    { id: 'apt_sale', name: 'شقق للبيع' }, { id: 'apt_rent', name: 'شقق للإيجار' }, { id: 'land', name: 'أراضي' }, { id: 'villa', name: 'فيلات' },
    { id: 'shop', name: 'محلات' }, { id: 'office', name: 'مكاتب' }, { id: 'factory', name: 'مصانع ومخازن' } ] },
  { id: 'furniture', name: 'أثاث ومفروشات' }, { id: 'home', name: 'أدوات منزلية' }, { id: 'kitchen', name: 'أجهزة مطبخ' },
  { id: 'clothes', name: 'ملابس وأحذية' }, { id: 'kids', name: 'مستلزمات أطفال' }, { id: 'beauty', name: 'صحة وجمال' },
  { id: 'sports', name: 'رياضة' }, { id: 'pets', name: 'حيوانات' }, { id: 'tools', name: 'أدوات ومعدات' },
  { id: 'services', name: 'خدمات' }, { id: 'jobs', name: 'وظائف' }, { id: 'other', name: 'أغراض أخرى' } ];
const FINISH = ['على الطوب', 'نصف تشطيب', 'تشطيب عادي', 'سوبر لوكس', 'ألترا سوبر لوكس', 'مفروشة'];
function load(raw) {
  if (raw) { db = JSON.parse(raw); db.orders = db.orders || []; db.reveals = db.reveals || []; db.settings = db.settings || { directContact: false }; return; }
  if (!pool && fs.existsSync(DB_FILE)) { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); db.orders = db.orders || []; db.reveals = db.reveals || []; db.settings = db.settings || { directContact: false }; return; }
  db = { categories: CATS, ads: [], users: {}, log: [], seq: 0, orders: [], oseq: 0, reveals: [], settings: { directContact: false } };
  const t = now();
  const mk = (o, i) => ({ id: 'ad' + (++db.seq), views: 0, status: 'published', sample: true, images: [], createdAt: t - i * 3600e3 * 5, updatedAt: t - i * 3600e3 * 5, ...o });
  db.users['01000000001'] = { phone: '01000000001', name: 'مثال', pinHash: null, suspended: false, createdAt: t, sample: true };
  const base = { name: 'مثال', phone: '01000000001', whatsapp: '01000000001' };
  db.ads.push(
    mk({ ...base, type: 'sell', title: 'آيفون ١٣ بحالة جيدة (إعلان تجريبي)', desc: 'هذا إعلان تجريبي لتوضيح شكل المتجر. تقدر تمسحه من لوحة الإدارة.', price: 18500, negotiable: true, cat: 'phones', gov: 'القاهرة', city: 'مدينة نصر' }, 0),
    mk({ ...base, type: 'sell', title: 'شقة ١٢٠ متر للبيع (إعلان تجريبي)', desc: 'إعلان تجريبي لعقار. شقة بتشطيب سوبر لوكس.', price: 2400000, negotiable: true, cat: 'realestate', sub: 'apt_sale', deal: 'own', re: { area: 120, rooms: 3, floor: 4, finish: 'سوبر لوكس' }, gov: 'الجيزة', city: 'الدقي' }, 1),
    mk({ ...base, type: 'want', title: 'مطلوب لابتوب للدراسة (إعلان تجريبي)', desc: 'إعلان تجريبي لطلب شراء. الميزانية المتوقعة مكتوبة بدل السعر.', price: 12000, negotiable: true, cat: 'computers', gov: 'الإسكندرية', city: 'سموحة' }, 2),
    mk({ ...base, type: 'sell', title: 'خدمة نقل أثاث (إعلان تجريبي)', desc: 'إعلان تجريبي لخدمة. نقل وفك وتركيب داخل القاهرة الكبرى.', price: null, negotiable: true, cat: 'services', gov: 'القاهرة', city: 'التجمع' }, 3));
  save();
}
let saveTimer = null;
let dirty = false, flushing = false;
async function flush() {
  if (flushing) return; flushing = true;
  try { while (dirty) { dirty = false; await pool.query("insert into kv(k,v) values('db',$1) on conflict (k) do update set v=excluded.v", [JSON.stringify(db)]); } }
  catch (e) { console.error('save failed', e.message); dirty = true; setTimeout(() => { flushing = false; flush(); }, 3000); return; }
  flushing = false;
}
function save() {
  if (pool) { dirty = true; setTimeout(flush, 150); return; }
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}
function log(msg) { db.log.unshift({ t: now(), msg }); db.log = db.log.slice(0, 200); }
if (!DATABASE_URL) load();

const sha = (s, salt) => crypto.createHash('sha256').update(salt + ':' + s).digest('hex');
const phoneOk = p => /^01[0125]\d{8}$/.test(p);
const toEn = s => String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[\s\-+]/g, '');
const normPhone = p => { p = toEn(p); if (p.startsWith('0020')) p = '0' + p.slice(4); else if (p.startsWith('20') && p.length === 12) p = '0' + p.slice(2); return p; };

// --- admin sessions (in memory; password file read at each login) ---
const sessions = new Map();
const attempts = new Map();
function tooMany(key, max = 8, win = 10 * 60e3) {
  const a = (attempts.get(key) || []).filter(t => now() - t < win);
  attempts.set(key, a);
  return a.length >= max;
}
function fail(key) { (attempts.get(key) || attempts.set(key, []).get(key)).push(now()); }
function isAdmin(req) {
  const m = /(?:^|;\s*)adm=([a-f0-9]+)/.exec(req.headers.cookie || '');
  const s = m && sessions.get(m[1]);
  return !!(s && s > now());
}


function getG(req) {
  const m = /(?:^|;\s*)gu=([a-f0-9]+)/.exec(req.headers.cookie || '');
  const se = m && db.gsess && db.gsess[m[1]];
  if (!se || se.exp < now()) return null;
  const u = db.gusers && db.gusers[se.sub];
  return u && !u.suspended ? { sub: se.sub, ...u } : null;
}
const keyH = k => crypto.createHash('sha256').update('ak:' + String(k || '')).digest('hex');
function ownsAd(req, key, ad) { const g = getG(req); if (g && ad.owner === g.sub) return true; return !!(key && ad.keyHash && ad.keyHash === keyH(key)); }

// ---- stats ----
const TZ = 'Africa/Cairo';
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const dayKey = (t = now()) => dayFmt.format(new Date(t));
const BOT = /bot|crawl|spider|slurp|preview|fetch|monitor|uptime|curl|wget|python|java\/|go-http|axios|node-fetch|scrapy|facebookexternalhit|whatsapp|telegram|headless|lighthouse|pingdom|httpclient|okhttp|libwww|php/i;
function visitorHash(req, withDay) {
  const ip = String((req.headers['x-forwarded-for'] || req.socket.remoteAddress || '')).split(',')[0].trim();
  const ua = String(req.headers['user-agent'] || '');
  db.statSalt = db.statSalt || uid(16);
  return crypto.createHash('sha256').update(db.statSalt + '|' + ip + '|' + ua + (withDay ? '|' + dayKey() : '')).digest('hex').slice(0, 16);
}
function recordHit(req, adId, key) {
  const ua = String(req.headers['user-agent'] || '');
  if (!ua || BOT.test(ua)) return { counted: false, why: 'bot' };
  if (isAdmin(req)) return { counted: false, why: 'admin' };
  db.stats = db.stats || { days: {}, totalPv: 0, totalUv: 0 };
  const st = db.stats, today = dayKey();
  for (const d of Object.keys(st.days)) if (d !== today) delete st.days[d].seen;
  const day = st.days[today] = st.days[today] || { pv: 0, uv: 0, av: 0, seen: {} };
  day.seen = day.seen || {};
  const hd = visitorHash(req, true);
  day.pv++; st.totalPv++;
  if (!day.seen[hd]) { day.seen[hd] = 1; day.uv++; st.totalUv++; }
  let adCounted = false;
  if (adId) {
    const ad = db.ads.find(a => a.id === adId);
    if (ad && ad.status !== 'deleted' && !ownsAd(req, key, ad)) {
      if (ad.vday !== today) { ad.vday = today; ad.vtoday = []; }
      if (!ad.vtoday.includes(hd)) {
        ad.vtoday.push(hd); ad.views = (ad.views || 0) + 1; day.av = (day.av || 0) + 1; adCounted = true;
        ad.vset = ad.vset || []; const ha = visitorHash(req, false);
        if (!ad.vset.includes(ha)) { ad.vset.push(ha); ad.uviews = (ad.uviews || 0) + 1; if (ad.vset.length > 5000) ad.vset.shift(); }
      }
    }
  }
  save();
  return { counted: true, adCounted };
}
function statsReport() {
  const st = db.stats || { days: {}, totalPv: 0, totalUv: 0 }, today = dayKey();
  const ymd = t => dayKey(t);
  const yest = ymd(now() - 86400e3), mo = today.slice(0, 7);
  const g = k => st.days[k] || { pv: 0, uv: 0, av: 0 };
  const series = [];
  for (let i = 13; i >= 0; i--) { const k = ymd(now() - i * 86400e3); series.push({ day: k, pv: g(k).pv, uv: g(k).uv }); }
  let mpv = 0, muv = 0; for (const k of Object.keys(st.days)) if (k.startsWith(mo)) { mpv += st.days[k].pv; muv += st.days[k].uv; }
  const live = db.ads.filter(a => a.status !== 'deleted');
  return {
    today: { pv: g(today).pv, uv: g(today).uv }, yesterday: { pv: g(yest).pv, uv: g(yest).uv }, month: { pv: mpv, uv: muv }, total: { pv: st.totalPv, uv: st.totalUv },
    series, adViewsTotal: live.reduce((n, a) => n + (a.views || 0), 0), adViewsToday: g(today).av || 0,
    top: [...live].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 10).filter(a => a.views).map(a => ({ id: a.id, title: a.title, views: a.views || 0, uviews: a.uviews || 0, status: a.status }))
  };
}
function pub(ad) {
  const { orderId, keyHash, owner, vset, vday, vtoday, ...rest } = ad;
  return { ...rest, reserved: ad.status === 'reserved', sold: ad.status === 'sold' };
}
function pubFull(ad) { const { keyHash, owner, vset, vday, vtoday, ...r0 } = ad; return { ...r0, reserved: ad.status === 'reserved', sold: ad.status === 'sold' }; }
function userOf(ad) { return db.users[ad.phone]; }
function visible(ad) { const u = userOf(ad); return (ad.status === 'published' || ad.status === 'reserved') && !(u && u.suspended); }

function authOwner(phone, pin) {
  phone = normPhone(phone);
  const u = db.users[phone];
  if (!u || !u.pinHash) return null;
  if (u.suspended) return 'suspended';
  if (tooMany('pin:' + phone)) return 'locked';
  if (sha(pin, u.salt) !== u.pinHash) { fail('pin:' + phone); return null; }
  return u;
}

function body(req, limit = 1 << 20) {
  return new Promise((res, rej) => {
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { rej(new Error('too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => res(Buffer.concat(chunks)));
    req.on('error', rej);
  });
}
const json = (res, code, obj, extra = {}) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra }); res.end(JSON.stringify(obj)); };
const err = (res, code, message) => json(res, code, { error: message });

function validateAd(b, cats) {
  const out = {};
  out.type = b.type === 'want' ? 'want' : 'sell';
  out.title = String(b.title || '').trim();
  out.desc = String(b.desc || '').trim();
  if (out.title.length < 3 || out.title.length > 90) return 'العنوان لازم يكون من ٣ إلى ٩٠ حرف';
  if (out.desc.length < 5 || out.desc.length > 3000) return 'الوصف لازم يكون من ٥ إلى ٣٠٠٠ حرف';
  const pr = b.price === '' || b.price == null ? null : Number(b.price);
  if (pr != null && (!isFinite(pr) || pr < 0 || pr > 1e10)) return 'السعر غير صحيح';
  out.price = pr;
  out.negotiable = !!b.negotiable;
  if (!cats.some(c => c.id === b.cat)) return 'اختار القسم';
  out.cat = b.cat;
  const catObj = cats.find(c => c.id === b.cat);
  if (catObj.subs) {
    if (!catObj.subs.some(x => x.id === b.sub)) return 'اختار نوع العقار';
    out.sub = b.sub;
    if (!['own', 'rent'].includes(b.deal)) return 'اختار تمليك أو إيجار';
    out.deal = b.deal;
    const re = b.re || {};
    const area = Number(re.area), rooms = re.rooms === '' || re.rooms == null ? null : Number(re.rooms), floor = re.floor === '' || re.floor == null ? null : Number(re.floor);
    if (!(area > 0 && area < 1e7)) return 'اكتب المساحة بالمتر';
    if (rooms != null && !(rooms >= 0 && rooms < 100)) return 'عدد الغرف غير صحيح';
    if (floor != null && !(floor >= -2 && floor < 200)) return 'رقم الدور غير صحيح';
    out.re = { area, rooms, floor, finish: FINISH.includes(re.finish) ? re.finish : '' };
  }
  if (!GOVS.includes(b.gov)) return 'اختار المحافظة';
  out.gov = b.gov;
  out.city = String(b.city || '').trim().slice(0, 60);
  out.name = String(b.name || '').trim();
  if (out.name.length < 2 || out.name.length > 50) return 'اكتب اسمك';
  out.phone = normPhone(b.phone);
  if (!phoneOk(out.phone)) return 'رقم التليفون لازم يكون رقم موبايل مصري من ١١ رقم (مثال 01012345678)';
  const wa = b.whatsapp ? normPhone(b.whatsapp) : out.phone;
  if (!phoneOk(wa)) return 'رقم الواتساب غير صحيح';
  out.whatsapp = wa;
  const imgs = Array.isArray(b.images) ? b.images : [];
  if (imgs.length > 8) return 'أقصى عدد صور ٨';
  if (!imgs.every(u => /^\/img\/[a-f0-9]{16}\.(jpg|png|webp)$/.test(u))) return 'صورة غير صالحة';
  out.images = imgs;
  return out;
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json' };
function serveFile(res, file, cache) {
  fs.readFile(file, (e, buf) => {
    if (e) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('غير موجود'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': cache || 'no-cache' });
    res.end(buf);
  });
}

function sendBlob(res, buf, p, cache) {
  if (!buf) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIMES[p.split('.').pop()] || 'application/octet-stream', 'Cache-Control': cache }); res.end(buf);
}
function sortAds(list, sort) {
  if (sort === 'cheap') list.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  else if (sort === 'exp') list.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  else list.sort((a, b) => b.createdAt - a.createdAt);
  return list;
}

async function api(req, res, url) {
  const p = url.pathname, m = req.method, q = url.searchParams;
  if (p === '/api/config' && m === 'GET') return json(res, 200, { categories: db.categories, govs: GOVS, finish: FINISH });

  if (p === '/api/ads' && m === 'GET') {
    let list = db.ads.filter(visible);
    const text = (q.get('q') || '').trim().toLowerCase();
    if (text) list = list.filter(a => (a.title + ' ' + a.desc + ' ' + a.city).toLowerCase().includes(text));
    if (q.get('cat')) list = list.filter(a => a.cat === q.get('cat'));
    if (q.get('gov')) list = list.filter(a => a.gov === q.get('gov'));
    if (q.get('type')) list = list.filter(a => a.type === q.get('type'));
    if (q.get('sub')) list = list.filter(a => a.sub === q.get('sub'));
    if (q.get('deal')) list = list.filter(a => a.deal === q.get('deal'));
    if (q.get('min')) list = list.filter(a => a.price != null && a.price >= Number(q.get('min')));
    if (q.get('max')) list = list.filter(a => a.price != null && a.price <= Number(q.get('max')));
    sortAds(list, q.get('sort'));
    return json(res, 200, { total: list.length, ads: list.slice(0, 200).map(pub) });
  }
  let mm;
  if ((mm = /^\/api\/ads\/(ad\d+)$/.exec(p)) && m === 'GET') {
    const ad = db.ads.find(a => a.id === mm[1]);
    if (!ad || !(visible(ad) || (ad.status === 'sold' && !(userOf(ad) || {}).suspended))) return err(res, 404, 'الإعلان مش موجود أو غير منشور');
    return json(res, 200, pub(ad));
  }
  if (p === '/api/upload' && m === 'POST') {
    const ct = (req.headers['content-type'] || '').split(';')[0];
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[ct];
    if (!ext) return err(res, 415, 'نوع الصورة غير مدعوم');
    if (tooMany('up:' + req.socket.remoteAddress, 120, 3600e3)) return err(res, 429, 'كتير أوي، جرّب بعد شوية');
    fail('up:' + req.socket.remoteAddress);
    const buf = await body(req, 6 << 20);
    const sig = buf.slice(0, 4).toString('hex');
    const good = (ext === 'jpg' && sig.startsWith('ffd8ff')) || (ext === 'png' && sig === '89504e47') || (ext === 'webp' && buf.slice(0, 4).toString() === 'RIFF');
    if (!good) return err(res, 415, 'الملف مش صورة صالحة');
    const name = uid(8) + '.' + ext;
    await putBlob('img', name, buf);
    return json(res, 200, { url: '/img/' + name });
  }
  if (p === '/api/ads' && m === 'POST') {
    const b = JSON.parse((await body(req)).toString() || '{}');
    const v = validateAd(b, db.categories);
    if (typeof v === 'string') return err(res, 400, v);
    const g = getG(req);
    const key = g ? null : uid(16);
    const ad = { id: 'ad' + (++db.seq), views: 0, status: 'published', createdAt: now(), updatedAt: now(), ...v, owner: g ? g.sub : null, keyHash: key ? keyH(key) : null };
    db.ads.push(ad); log('إعلان جديد: ' + ad.title); save();
    return json(res, 201, { ...pubFull(ad), key });
  }
  if (p === '/api/my' && m === 'POST') {
    const b = JSON.parse((await body(req)).toString() || '{}');
    const keys = b.keys && typeof b.keys === 'object' ? b.keys : {};
    const g = getG(req);
    const list = db.ads.filter(a => a.status !== 'deleted' && ((g && a.owner === g.sub) || (keys[a.id] && a.keyHash === keyH(keys[a.id])))).sort((a, c) => c.createdAt - a.createdAt);
    return json(res, 200, { ads: list.map(pubFull) });
  }
  if (p === '/api/hit' && m === 'POST') {
    if (tooMany('hit:' + req.socket.remoteAddress, 300, 600e3)) return json(res, 200, { ok: false });
    fail('hit:' + req.socket.remoteAddress);
    let b = {}; try { b = JSON.parse((await body(req, 4096)).toString() || '{}'); } catch (e) {}
    const r = recordHit(req, /^ad\d+$/.test(b.ad || '') ? b.ad : null, b.key);
    return json(res, 200, { ok: true, counted: r.counted });
  }
  if (p === '/api/me' && m === 'GET') { const g = getG(req); return json(res, 200, { user: g ? { name: g.name, email: g.email, picture: g.picture } : null }); }
  if (p === '/api/logout' && m === 'POST') { return json(res, 200, { ok: true }, { 'Set-Cookie': 'gu=; Path=/; Max-Age=0' }); }
  if (p === '/api/claim' && m === 'POST') {
    const b = JSON.parse((await body(req)).toString() || '{}');
    const g = getG(req); if (!g) return err(res, 401, 'سجّل دخول بجوجل الأول');
    const keys = b.keys && typeof b.keys === 'object' ? b.keys : {};
    let n = 0; for (const a of db.ads) if (!a.owner && keys[a.id] && a.keyHash === keyH(keys[a.id])) { a.owner = g.sub; n++; }
    if (n) { log('ربط ' + n + ' إعلان بحساب جوجل'); save(); }
    return json(res, 200, { claimed: n });
  }
  if ((mm = /^\/api\/ads\/(ad\d+)\/(update|status|delete)$/.exec(p)) && m === 'POST') {
    const b = JSON.parse((await body(req)).toString() || '{}');
    const ad = db.ads.find(a => a.id === mm[1]);
    if (!ad || ad.status === 'deleted') return err(res, 404, 'الإعلان مش موجود');
    if (!ownsAd(req, b.key, ad)) return err(res, 403, 'مش مسموح لك تعدل الإعلان ده من الجهاز ده');
    if (mm[2] === 'delete') { ad.status = 'deleted'; ad.updatedAt = now(); log('حذف إعلان: ' + ad.title); }
    else if (mm[2] === 'status') {
      if (ad.status === 'suspended') return err(res, 403, 'الإعلان ده موقوف من الإدارة');
      if (!['published', 'unpublished', 'reserved', 'sold'].includes(b.status)) return err(res, 400, 'حالة غير صحيحة');
      ad.status = b.status; ad.updatedAt = now(); log(({published:'نشر ',unpublished:'إلغاء نشر ',reserved:'حجز ',sold:'تم بيع '}[b.status]) + ad.title);
    } else {
      const v = validateAd({ ...b.ad }, db.categories);
      if (typeof v === 'string') return err(res, 400, v);
      Object.assign(ad, v, { updatedAt: now(), sample: false });
      log('تعديل إعلان: ' + ad.title);
    }
    save();
    return json(res, 200, pubFull(ad));
  }

  // ---- admin ----
  if (p === '/api/admin/login' && m === 'POST') {
    const ipk = 'adm:' + req.socket.remoteAddress;
    if (tooMany(ipk, 6)) return err(res, 429, 'محاولات كتير، جرّب بعد ١٠ دقايق');
    const b = JSON.parse((await body(req)).toString() || '{}');
    let okPw = false;
    if (db.settings.adminPw) {
      const h = crypto.scryptSync(String(b.password || ''), Buffer.from(db.settings.adminPw.salt, 'hex'), 32);
      okPw = crypto.timingSafeEqual(h, Buffer.from(db.settings.adminPw.hash, 'hex'));
    } else {
      const real = (process.env.ADMIN_PASSWORD || fs.readFileSync(PW_FILE, 'utf8')).trim();
      const a = Buffer.from(String(b.password || '')), r = Buffer.from(real);
      okPw = a.length === r.length && crypto.timingSafeEqual(a, r);
    }
    if (!okPw) { fail(ipk); return err(res, 401, 'كلمة السر غلط'); }
    const tok = uid(16); sessions.set(tok, now() + 12 * 3600e3);
    return json(res, 200, { ok: true }, { 'Set-Cookie': `adm=${tok}; HttpOnly; Path=/; Max-Age=43200; SameSite=Strict` });
  }
  if (p.startsWith('/api/admin/')) {
    if (!isAdmin(req)) return err(res, 401, 'لازم تسجل دخول');
    if (p === '/api/admin/stats' && m === 'GET') return json(res, 200, statsReport());
    if (p === '/api/admin/logout' && m === 'POST') { return json(res, 200, { ok: true }, { 'Set-Cookie': 'adm=; Path=/; Max-Age=0' }); }
    if (p === '/api/admin/data' && m === 'GET') {
      const cnt = s => db.ads.filter(a => a.status === s).length;
      return json(res, 200, {
        stats: { ads: db.ads.length - cnt('deleted'), published: cnt('published'), unpublished: cnt('unpublished'), suspended: cnt('suspended'), deleted: cnt('deleted'), users: new Set(db.ads.map(a => a.phone)).size, suspendedUsers: Object.values(db.users).filter(u => u.suspended).length, sell: db.ads.filter(a => a.type === 'sell' && a.status === 'published').length, want: db.ads.filter(a => a.type === 'want' && a.status === 'published').length },
        ads: [...db.ads].sort((a, b) => b.updatedAt - a.updatedAt),
        users: [...new Set(db.ads.map(a => a.phone))].map(ph => { const u = db.users[ph] || {}; const as = db.ads.filter(a => a.phone === ph); return { phone: ph, name: u.name || as[0].name, suspended: !!u.suspended, createdAt: u.createdAt || as[as.length - 1].createdAt, adCount: as.filter(a => a.status !== 'deleted').length }; }),
        categories: db.categories, log: db.log.slice(0, 30)
      });
    }
    if (p === '/api/admin/delete-samples' && m === 'POST') {
      let n = 0; for (const a of db.ads) if (a.sample && a.status !== 'deleted') { a.status = 'deleted'; a.updatedAt = now(); n++; }
      log('الإدارة: حذف الإعلانات التجريبية (' + n + ')'); save(); return json(res, 200, { deleted: n });
    }

    if ((mm = /^\/api\/admin\/ads\/(ad\d+)$/.exec(p)) && m === 'POST') {
      const b = JSON.parse((await body(req)).toString() || '{}');
      const ad = db.ads.find(a => a.id === mm[1]);
      if (!ad) return err(res, 404, 'مش موجود');
      if (!['published', 'suspended', 'deleted', 'unpublished'].includes(b.status)) return err(res, 400, 'حالة غير صحيحة');
      ad.status = b.status; ad.updatedAt = now(); log('الإدارة: ' + ({published:'تفعيل',suspended:'إيقاف',deleted:'حذف',unpublished:'إلغاء نشر'}[b.status]) + ' - ' + ad.title); save();
      return json(res, 200, { ok: true });
    }
    if ((mm = /^\/api\/admin\/users\/(\d+)$/.exec(p)) && m === 'POST') {
      const b = JSON.parse((await body(req)).toString() || '{}');
      let u = db.users[mm[1]];
      if (!u) { const a0 = db.ads.find(a => a.phone === mm[1]); if (!a0) return err(res, 404, 'مش موجود'); u = db.users[mm[1]] = { phone: mm[1], name: a0.name, suspended: false, createdAt: a0.createdAt }; }
      u.suspended = !!b.suspended; log('الإدارة: ' + (u.suspended ? 'إيقاف ' : 'تفعيل ') + u.phone); save();
      return json(res, 200, { ok: true });
    }
    if (p === '/api/admin/categories' && m === 'POST') {
      const b = JSON.parse((await body(req)).toString() || '{}');
      const name = String(b.name || '').trim().slice(0, 40);
      if (name.length < 2) return err(res, 400, 'اكتب اسم القسم');
      if (b.id) { const c = db.categories.find(c => c.id === b.id); if (!c) return err(res, 404, 'مش موجود'); c.name = name; log('تعديل قسم: ' + name); }
      else { db.categories.push({ id: 'c' + uid(3), name }); log('قسم جديد: ' + name); }
      save();
      return json(res, 200, { categories: db.categories });
    }
  }
  return err(res, 404, 'مسار غير معروف');
}


// ---- Google sign-in (admin) ----
const GID = process.env.GOOGLE_CLIENT_ID, GSEC = process.env.GOOGLE_CLIENT_SECRET;
const BASE_URL = (process.env.BASE_URL || 'https://suqna.onrender.com').replace(/\/$/, '');
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'abokremmostafah@gmail.com').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
function httpsPost(host, pth, form) {
  return new Promise((resolve, reject) => {
    const data = new URLSearchParams(form).toString();
    const rq = require('https').request({ host, path: pth, method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(data) } }, r => {
      const ch = []; r.on('data', c => ch.push(c)); r.on('end', () => { try { resolve(JSON.parse(Buffer.concat(ch).toString())); } catch (e) { reject(e); } });
    });
    rq.on('error', reject); rq.setTimeout(15000, () => rq.destroy(new Error('timeout'))); rq.end(data);
  });
}
function page(res, status, msg, extra) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'text/html; charset=utf-8' }, extra || {}));
  res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body dir="rtl" style="font-family:sans-serif;padding:24px;max-width:480px;margin:auto"><p>' + msg + '</p><p><a href="/admin">رجوع</a></p>');
}
async function googleAuth(req, res, url, p) {
  if (!GID || !GSEC) return page(res, 503, 'الدخول بجوجل لسه مش متفعّل على السيرفر.');
  if (p === '/auth/google') {
    const st = uid(16);
    const q = new URLSearchParams({ client_id: GID, redirect_uri: BASE_URL + '/auth/google/callback', response_type: 'code', scope: 'openid email profile', state: st, prompt: 'select_account' });
    const gm = url.searchParams.get('admin') ? 'a' : 'u';
    res.writeHead(302, { Location: 'https://accounts.google.com/o/oauth2/v2/auth?' + q, 'Set-Cookie': [`gst=${st}; HttpOnly; Path=/; Max-Age=600; SameSite=Lax; Secure`, `gm=${gm}; HttpOnly; Path=/; Max-Age=600; SameSite=Lax; Secure`] });
    return res.end();
  }
  const cm = /(?:^|;\s*)gst=([a-f0-9]+)/.exec(req.headers.cookie || '');
  if (!cm || cm[1] !== url.searchParams.get('state') || !url.searchParams.get('code')) return page(res, 400, 'الطلب غير صالح، جرّب تاني.');
  let t;
  try { t = await httpsPost('oauth2.googleapis.com', '/token', { code: url.searchParams.get('code'), client_id: GID, client_secret: GSEC, redirect_uri: BASE_URL + '/auth/google/callback', grant_type: 'authorization_code' }); } catch (e) { return page(res, 502, 'تعذّر الاتصال بجوجل.'); }
  if (!t.id_token) return page(res, 401, 'فشل الدخول بجوجل.');
  let c; try { c = JSON.parse(Buffer.from(t.id_token.split('.')[1], 'base64url').toString()); } catch (e) { return page(res, 401, 'فشل الدخول بجوجل.'); }
  if (c.aud !== GID || !/accounts\.google\.com$/.test(c.iss || '') || !c.email_verified) return page(res, 401, 'فشل الدخول بجوجل.');
  const email = String(c.email || '').toLowerCase();
  const isAdminMode = /(?:^|;\s*)gm=a/.test(req.headers.cookie || '');
  const isAdm = ADMIN_EMAILS.includes(email);
  const clear = ['gst=; Path=/; Max-Age=0', 'gm=; Path=/; Max-Age=0'];
  if (isAdminMode && !isAdm) { log('محاولة دخول إدارة مرفوضة: ' + email); return page(res, 403, 'الحساب ' + email.replace(/[<>&]/g, '') + ' مش مصرّح له بدخول الإدارة.', { 'Set-Cookie': clear }); }
  const cookies = clear.slice();
  db.gusers = db.gusers || {}; db.gsess = db.gsess || {};
  const prev = db.gusers[c.sub] || {};
  db.gusers[c.sub] = { ...prev, name: c.name || email, email, picture: c.picture || '', createdAt: prev.createdAt || now(), lastLogin: now() };
  for (const k of Object.keys(db.gsess)) if (db.gsess[k].exp < now()) delete db.gsess[k];
  const gt = uid(24); db.gsess[gt] = { sub: c.sub, exp: now() + 30 * 86400e3 };
  cookies.push(`gu=${gt}; HttpOnly; Path=/; Max-Age=${30 * 86400}; SameSite=Lax; Secure`);
  let loc = '/#/mine?claim=1';
  if (isAdminMode && isAdm) { const tok = uid(16); sessions.set(tok, now() + 12 * 3600e3); cookies.push(`adm=${tok}; HttpOnly; Path=/; Max-Age=43200; SameSite=Lax; Secure`); log('دخول الإدارة بجوجل: ' + email); loc = '/admin'; }
  else log('دخول مستخدم بجوجل: ' + email);
  save();
  res.writeHead(302, { Location: loc, 'Set-Cookie': cookies });
  return res.end();
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const p = decodeURIComponent(url.pathname);
    if (p === '/auth/google' || p === '/auth/google/callback') return await googleAuth(req, res, url, p);
    if (p.startsWith('/api/')) return await api(req, res, url);
    if (p.startsWith('/proof/')) { if (!isAdmin(req)) { res.writeHead(401); return res.end(); } return sendBlob(res, await getBlob('proof', p), p, 'private, max-age=600'); }
    if (p.startsWith('/img/')) return sendBlob(res, await getBlob('img', p), p, 'public, max-age=31536000, immutable');
    if (p.startsWith('/admin/setup/')) {
      const real = process.env.ADMIN_ENTER_TOKEN || '';
      const ipk = 'set:' + req.socket.remoteAddress;
      const hdr = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
      const a = Buffer.from(p.slice(13)), r = Buffer.from(real);
      if (real.length < 32 || tooMany(ipk, 8) || a.length !== r.length || !crypto.timingSafeEqual(a, r)) { fail(ipk); res.writeHead(404); return res.end(); }
      if (db.settings.setupDone) { res.writeHead(410, hdr); return res.end('<!doctype html><meta charset="utf-8"><body dir="rtl" style="font-family:sans-serif;padding:24px">رابط الإعداد اتستخدم قبل كده. ادخل من <a href="/admin">/admin</a>.'); }
      const formHtml = m => '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body dir="rtl" style="font-family:Cairo,sans-serif;padding:20px;max-width:420px;margin:auto"><h2>كلمة سر لوحة الإدارة</h2>' + (m ? '<p style="color:#b00">' + m + '</p>' : '') + '<form method="post"><p><label>كلمة السر الجديدة (٨ حروف على الأقل)<br><input name="pw" type="password" autocomplete="new-password" style="width:100%;padding:10px;font-size:16px"></label></p><p><label>تأكيد كلمة السر<br><input name="pw2" type="password" autocomplete="new-password" style="width:100%;padding:10px;font-size:16px"></label></p><button style="padding:10px 18px;font-size:16px">حفظ</button></form>';
      if (req.method !== 'POST') { res.writeHead(200, hdr); return res.end(formHtml('')); }
      const f = new URLSearchParams((await body(req)).toString());
      const pw = f.get('pw') || '';
      if (pw.length < 8) { res.writeHead(200, hdr); return res.end(formHtml('كلمة السر أقل من ٨ حروف.')); }
      if (pw !== f.get('pw2')) { res.writeHead(200, hdr); return res.end(formHtml('التأكيد مش مطابق.')); }
      const salt = crypto.randomBytes(16);
      db.settings.adminPw = { salt: salt.toString('hex'), hash: crypto.scryptSync(pw, salt, 32).toString('hex') };
      db.settings.setupDone = true; sessions.clear();
      log('الإدارة: اتحفظت كلمة سر جديدة'); save();
      res.writeHead(302, { Location: '/admin', 'Cache-Control': 'no-store' }); return res.end();
    }
    if (p.startsWith('/admin/enter/')) {
      const real = process.env.ADMIN_ENTER_TOKEN || '';
      const ipk = 'ent:' + req.socket.remoteAddress;
      if (real.length < 32 || tooMany(ipk, 8)) { res.writeHead(404); return res.end(); }
      const a = Buffer.from(p.slice(13)), r = Buffer.from(real);
      if (a.length !== r.length || !crypto.timingSafeEqual(a, r)) { fail(ipk); res.writeHead(404); return res.end(); }
      const tok = uid(16); sessions.set(tok, now() + 24 * 3600e3);
      log('دخول الإدارة برابط مباشر');
      res.writeHead(302, { Location: '/admin', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'Set-Cookie': `adm=${tok}; HttpOnly; Path=/; Max-Age=86400; SameSite=Lax; Secure` });
      return res.end();
    }
    if (p === '/privacy' || p === '/terms' || p === '/about') return serveFile(res, path.join(ROOT, 'public', p.slice(1) + '.html'));
    if (p === '/admin' || p === '/admin/') return serveFile(res, path.join(ROOT, 'public', 'admin.html'));
    const f = path.join(ROOT, 'public', p === '/' ? 'index.html' : path.normalize(p).replace(/^(\.\.[\/\\])+/, ''));
    if (!f.startsWith(path.join(ROOT, 'public'))) { res.writeHead(403); return res.end(); }
    return serveFile(res, f, p.startsWith('/fonts/') ? 'public, max-age=31536000' : 'no-cache');
  } catch (e) {
    if (e.message === 'too_large') return err(res, 413, 'الحجم كبير');
    console.error(e); if (!res.headersSent) err(res, 400, 'طلب غير صالح');
  }
});
(async () => {
  if (DATABASE_URL) { const raw = await pgInit(); load(raw); if (!raw) console.log('seeded new db'); }
  server.listen(PORT, () => console.log('listening ' + PORT + (pool ? ' (postgres)' : ' (files)')));
})().catch(e => { console.error('startup failed', e); process.exit(1); });
