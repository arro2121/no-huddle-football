// Friend games: each five character code opens one private room that holds two phones and passes messages between them.
// Nothing is stored for those. Online draft: Lobby keeps the waiting line and the rankings, and opens a sealed room for each pair.
// A player is a made-up name, a rating, wins and losses. Nobody can type a name or a message that a stranger would see.
// Everything else on the site is a plain file from ./site.
import { DurableObject } from 'cloudflare:workers';

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = /^\/(room|match)\/([BCDFGHJKMNPQRTVWXZ2-9]{5}|[a-f0-9]{32})$/.exec(url.pathname), online = url.pathname === '/online';
    if (url.pathname === '/report' || url.pathname.startsWith('/reports/')) return reports(req, env, url);
    if (url.pathname === '/me') return mine(req);
    if (!online && (!m || (m[1] === 'match') !== (m[2].length === 32))) return env.ASSETS.fetch(req);
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('This address is only for live games.', { status: 426 });
    let from = ''; try { from = new URL(req.headers.get('Origin')).host } catch (e) {}
    // the website itself, or the iPhone app, which serves its own files from capacitor://localhost
    if (from !== url.host && req.headers.get('Origin') !== 'capacitor://localhost') return new Response('Not allowed', { status: 403 });
    return online ? env.LOBBY.get(env.LOBBY.idFromName('main')).fetch(new Request(req, { headers: [...req.headers, ['x-near', near(req.cf)]] })) : env.ROOMS.get(env.ROOMS.idFromName(m[2])).fetch(req);
  }
};

// Every message of a match passes through its room, so the room should sit between the two phones. All we need for that is a rough
// spot on the map, to the nearest ten degrees. It is kept only while the player is connected
const near = cf => [cf?.latitude, cf?.longitude].map(v => Math.round((+v || 0) / 10) * 10).join(',') + (cf?.latitude ? '' : ',?');
const SPOTS = [['wnam', 40, -118], ['enam', 39, -77], ['weur', 49, 3], ['eeur', 50, 20], ['apac', 20, 115], ['oc', -34, 150]];
const apart = (a, b) => { const r = Math.PI / 180, h = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2; return 2 * Math.asin(Math.min(1, Math.sqrt(h))) };
function middle(a, b) { const P = [a, b].filter(s => /^-?\d+,-?\d+$/.test(s || '')).map(s => s.split(',').map(Number)); if (!P.length) return; return SPOTS.map(([n, ...p]) => [n, Math.max(...P.map(q => apart(p, q)))]).sort((x, y) => x[1] - y[1])[0][0] }

// Browsers can wipe what a page has saved after a week away, and the rating would be lost with it. The player's own random code is
// therefore also kept in a cookie that only this site can read, and handed back to the game when its own copy is missing.
const CODE = /^[a-f0-9]{32}$/;
async function mine(req) {
  const H = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json', Vary: 'Cookie' }, no = s => new Response('{}', { status: s, headers: H });
  const site = req.headers.get('Sec-Fetch-Site'); if (site ? site !== 'same-origin' : req.headers.get('X-Game') !== '1') return no(403);
  const set = (k, age) => ({ ...H, 'Set-Cookie': `nhk=${k}; Path=/me; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict` });
  if (req.method === 'DELETE') return new Response('{}', { headers: set('', 0) });
  if (req.method === 'POST') { const k = (await req.text()).slice(0, 40); return CODE.test(k) ? new Response('{}', { headers: set(k, 34560000) }) : no(400) }
  const k = (/(?:^|;\s*)nhk=([a-f0-9]{32})(?:;|$)/.exec(req.headers.get('Cookie') || '') || [])[1];
  return new Response(JSON.stringify(k ? { k } : {}), { headers: H });
}

// Bug reports. Players can only send. Reading needs a private key: only its SHA-256 is kept in settings, and with none set nobody can read.
const OPEN = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Cache-Control': 'no-store' };
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
async function reports(req, env, url) {
  const box = env.REPORTS.get(env.REPORTS.idFromName('main'));
  if (url.pathname === '/report') {
    if (req.method === 'OPTIONS') return new Response(null, { headers: OPEN });
    if (req.method !== 'POST') return new Response('Send only', { status: 405, headers: OPEN });
    if (+(req.headers.get('Content-Length') || 0) > 9000) return new Response('Too long', { status: 413, headers: OPEN });
    const body = await req.text(); if (body.length > 9000) return new Response('Too long', { status: 413, headers: OPEN });
    let r; try { r = JSON.parse(body) } catch (e) { return new Response('Bad report', { status: 400, headers: OPEN }) }
    const text = typeof r?.m === 'string' ? r.m.trim().slice(0, 400) : '', kind = String(r?.k || '');
    if (text.length < 4 || !['look', 'stuck', 'crash', 'play', 'online', 'idea'].includes(kind)) return new Response('Bad report', { status: 400, headers: OPEN });
    const ok = await box.add(await sha('nh' + (req.headers.get('CF-Connecting-IP') || '')), kind, text, JSON.stringify(r.i || {}).slice(0, 8000));
    return new Response(ok ? 'Thanks' : 'Slow down', { status: ok ? 200 : 429, headers: OPEN });
  }
  const want = env.REPORT_KEY_HASH || '', key = url.pathname.slice(9);
  if (want.length !== 64 || key.length < 32 || await sha(key) !== want) return new Response('Not found', { status: 404 });
  return new Response(JSON.stringify(await box.list(+(url.searchParams.get('after') || 0)), null, 1), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
export class Reports extends DurableObject {
  seen = new Map(); day = [0, 0];
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, k TEXT, m TEXT, i TEXT)') }
  // five an hour from one place and 300 a day in all. The address is only held in memory as a scrambled code, never saved
  add(who, k, m, i) {
    const now = Date.now(), d = Math.floor(now / 864e5), L = (this.seen.get(who) || []).filter(t => now - t < 36e5);
    if (this.day[0] !== d) this.day = [d, 0]; if (L.length >= 5 || this.day[1] >= 300) return false;
    L.push(now); this.seen.set(who, L); if (this.seen.size > 2000) this.seen.clear(); this.day[1]++;
    this.sql.exec('INSERT INTO reports(t,k,m,i) VALUES(?,?,?,?)', now, k, m, i);
    this.sql.exec('DELETE FROM reports WHERE t<? OR id<=(SELECT MAX(id) FROM reports)-1000', now - 90 * 864e5); return true;
  }
  list(after) { return this.sql.exec('SELECT * FROM reports WHERE id>? ORDER BY id LIMIT 25', after || 0).toArray().map(r => { let i; try { i = JSON.parse(r.i) } catch (e) { i = r.i } return { id: r.id, at: new Date(r.t).toISOString(), kind: r.k, says: r.m, info: i } }) }
}

export class Room extends DurableObject {
  rate = new Map();
  live(not) { return this.ctx.getWebSockets().filter(w => w !== not && w.readyState === 1 && !w.deserializeAttachment()?.gone) }
  tell(w, m) { try { w.send(m) } catch (e) {} }
  // friends who came to watch only listen: nothing they send goes anywhere, and the players see how many there are
  duo(not) { return this.live(not).filter(w => !w.deserializeAttachment()?.sp) }
  crowd(not) { const n = this.live(not).length - this.duo(not).length; for (const w of this.duo()) this.tell(w, JSON.stringify({ $w: n })) }
  drop(w, code, why) { w.serializeAttachment({ ...w.deserializeAttachment(), gone: 1 }); try { w.close(code, why) } catch (e) {} }

  async fetch(req) {
    const q = new URL(req.url).searchParams, id = (q.get('t') || '').slice(0, 24), how = q.get('h');
    const [client, server] = Object.values(new WebSocketPair());
    if (new URL(req.url).pathname.startsWith('/match/')) return this.ranked(server, client, id);
    const all = this.live(), old = all.filter(w => w.deserializeAttachment()?.id === id), others = all.filter(w => !old.includes(w));
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ id });
    // new: the code must be unused. join: someone must be waiting. back: a phone that lost its connection returns.
    const no = !id || others.length > 1 || (how === 'new' && others.length) ? 4003 : how === 'join' && !others.length ? 4004 : 0;
    if (no) this.drop(server, no, no === 4003 ? 'full' : 'nobody');
    else { for (const w of old) this.drop(w, 4001, 'replaced'); for (const w of others) { this.tell(w, 'hi'); this.tell(server, 'hi') } }
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, msg) {
    const at = ws.deserializeAttachment(); if (at?.gone || at?.sp) return;
    if (typeof msg !== 'string' || msg.length > 6000) return this.drop(ws, 1009, 'too big');
    const now = Date.now(); let r = this.rate.get(ws); if (!r || now - r.t > 1000) this.rate.set(ws, r = { t: now, n: 0 });
    if (++r.n > 150) return;
    if (at?.p !== undefined) {
      // two friends may set up a line straight between their phones. Strangers never can, because it would show each the other's address
      if (msg.startsWith('{"$":')) { if (at.fr) for (const w of this.duo(ws)) this.tell(w, msg); return }
      if (msg.startsWith('{"$')) return this.report(at.p, msg);
      this.keep(at.p, msg);
    }
    for (const w of this.live(ws)) this.tell(w, msg);
  }
  // the teams both players picked, for a friend who comes to watch later
  su = ['', ''];
  keep(p, msg) { if (!msg.includes('"su":{')) return; let x; try { x = JSON.stringify(JSON.parse(msg).d.su) } catch (e) { return } if (x === this.su[p]) return; this.su[p] = x; this.ctx.storage.put('su' + p, x) }
  webSocketClose(ws, code) { this.left(ws); try { ws.close(code >= 3000 && code < 5000 ? code : 1000) } catch (e) {} }
  webSocketError(ws) { this.left(ws) }
  left(ws) { this.rate.delete(ws); if (ws.deserializeAttachment()?.sp) return this.crowd(ws); if (!ws.deserializeAttachment()?.gone) for (const w of this.duo(ws)) this.tell(w, 'by'); if (ws.deserializeAttachment()?.p !== undefined) this.ctx.storage.setAlarm(Date.now() + 20000) }

  // ---- ranked rooms: two sealed seats, and the room itself decides who won ----
  async setup(m) { await this.ctx.storage.put({ m, seen: [0, 0], res: [null, null] }); await this.ctx.storage.setAlarm(Date.now() + 25000) }
  async ranked(server, client, id) {
    const S = await this.ctx.storage.get(['m', 'seen', 'end']), m = S.get('m'), p = m ? m.seats.findIndex(s => s.t === id) : -1;
    if (m && m.wk && id === m.wk) {
      const full = this.live().length - this.duo().length > 5, over = S.get('end'); this.ctx.acceptWebSocket(server); server.serializeAttachment({ id, sp: 1 });
      if (full || over) this.drop(server, over ? 4004 : 4003, over ? 'over' : 'full');
      else { const T = await this.ctx.storage.get(['su0', 'su1']); this.tell(server, JSON.stringify({ $s: [0, 1].map(k => [m.seats[k].t.slice(0, 6), T.get('su' + k) ? JSON.parse(T.get('su' + k)) : null]) })); this.crowd() }
      return new Response(null, { status: 101, webSocket: client });
    }
    const others = this.duo(), old = others.filter(w => w.deserializeAttachment()?.p === p);
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ id, p: p < 0 ? undefined : p, fr: m && m.fr ? 1 : 0 });
    if (p < 0) this.drop(server, 4004, 'nobody');
    else {
      for (const w of old) this.drop(w, 4001, 'replaced');
      for (const w of others) if (!old.includes(w)) { this.tell(w, 'hi'); this.tell(server, 'hi') }
      if (S.get('end')) this.tell(server, JSON.stringify({ $e: S.get('end')[p] }));
      else { const seen = S.get('seen'); if (!seen[p]) { seen[p] = 1; await this.ctx.storage.put('seen', seen) } }
    }
    return new Response(null, { status: 101, webSocket: client });
  }
  // both phones send the final score; it only counts when they agree
  async report(p, msg) {
    let r; try { r = JSON.parse(msg).$r } catch (e) { return }
    if (!Array.isArray(r) || r.length !== 2 || !r.every(v => Number.isInteger(v) && v >= 0 && v < 200)) return;
    const S = await this.ctx.storage.get(['res', 'end']); if (!S.get('res') || S.get('end')) return;
    const res = S.get('res'); if (res[p]) return; res[p] = r; await this.ctx.storage.put('res', res);
    if (!res[1 - p]) return this.ctx.storage.setAlarm(Date.now() + 20000);
    const a = Math.sign(res[0][0] - res[0][1]), b = Math.sign(res[1][1] - res[1][0]);
    return this.settle(a === b ? (a > 0 ? 0 : a < 0 ? 1 : .5) : null);
  }
  async alarm() {
    const S = await this.ctx.storage.get(['m', 'seen', 'res', 'end', 'wait']); if (!S.get('m')) return;
    if (S.get('end')) { if (!this.live().length) await this.ctx.storage.deleteAll(); return }
    const L = [0, 1].map(p => this.live().some(w => w.deserializeAttachment()?.p === p)), res = S.get('res'), seen = S.get('seen'), i = res[0] ? 0 : res[1] ? 1 : -1;
    if (i >= 0) {
      const d = res[i][0] - res[i][1];
      if (d < 0) return this.settle(1 - i);
      // the other phone left without a word, so the one score we have stands, even if this phone has closed the game since
      if (!L[1 - i]) return this.settle(d > 0 ? i : .5);
      if (S.get('wait')) return this.settle(d > 0 ? i : .5);
      await this.ctx.storage.put('wait', 1); return this.ctx.storage.setAlarm(Date.now() + 20000);
    }
    // nobody reported: whoever walked out loses, and a match that never really began does not count
    if (L[0] && L[1]) return;
    if (!L[0] && !L[1]) return this.settle(null);
    return this.settle(seen[0] && seen[1] ? (L[0] ? 0 : 1) : null);
  }
  async settle(win) {
    const m = await this.ctx.storage.get('m'), end = await this.env.LOBBY.get(this.env.LOBBY.idFromName('main')).finish(m.id, win);
    await this.ctx.storage.put('end', end); await this.ctx.storage.setAlarm(Date.now() + 60000);
    for (const w of this.live()) { const a = w.deserializeAttachment(); this.tell(w, JSON.stringify(a.sp ? { $x: 1 } : { $e: end[a.p] })) }
  }
}

const NA = ['Blitz', 'Turbo', 'Storm', 'Steel', 'Swift', 'Bold', 'Iron', 'Flash', 'Rapid', 'Solar', 'Royal', 'Sonic', 'Prime', 'Frost', 'Lucky', 'Mega'];
const NB = ['Hawk', 'Lion', 'Wolf', 'Bear', 'Shark', 'Eagle', 'Tiger', 'Cobra', 'Bison', 'Raven', 'Moose', 'Otter', 'Ram', 'Bull', 'Comet', 'Viper'];
const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const pick = a => a[crypto.getRandomValues(new Uint8Array(1))[0] % a.length], newName = () => pick(NA) + pick(NB) + (10 + crypto.getRandomValues(new Uint8Array(1))[0] % 90);

// Ranked seasons follow the calendar. The month is written as one number, like 202612
const month = (t = Date.now()) => { const d = new Date(t); return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1 };
const BOTS = ['Raven', 'Bison', 'Viper', 'Comet', 'Falcon', 'Badger', 'Rhino', 'Panther', 'Hornet', 'Grizzly', 'Jaguar', 'Mustang'], RND = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
const CUPWAIT = 25000, CUPMAX = 25 * 60000, CUPSHOW = 90000;

const MODES = ['q99', 'q80', 'quick', 'draft', 'mt'];
export class Lobby extends DurableObject {
  rate = new Map();
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, name TEXT NOT NULL, r REAL NOT NULL, w INT NOT NULL, l INT NOT NULL, t INT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS matches(id TEXT PRIMARY KEY, a TEXT NOT NULL, b TEXT NOT NULL, t INT NOT NULL, win REAL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS bots(id TEXT PRIMARY KEY, p TEXT NOT NULL, t INT NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS byr ON players(r DESC)');
    if (!this.sql.exec('PRAGMA table_info(players)').toArray().some(c => c.name === 'pl')) this.sql.exec('ALTER TABLE players ADD COLUMN pl INT NOT NULL DEFAULT 0');
    // st: wins in a row. pk: the best rating reached against people
    if (!this.sql.exec('PRAGMA table_info(players)').toArray().some(c => c.name === 'st')) { this.sql.exec('ALTER TABLE players ADD COLUMN st INT NOT NULL DEFAULT 0'); this.sql.exec('ALTER TABLE players ADD COLUMN pk REAL NOT NULL DEFAULT 0') }
    // sm: the month this rating belongs to. sw, sl: this month's record. sp: this month's best. lt, lm: how last season ended. cu: playoffs won online
    if (!this.sql.exec('PRAGMA table_info(players)').toArray().some(c => c.name === 'sm')) { for (const c of ['sm INT', 'sw INT', 'sl INT', 'sp REAL', 'lt REAL', 'lm INT', 'cu INT']) this.sql.exec('ALTER TABLE players ADD COLUMN ' + c + ' NOT NULL DEFAULT 0'); this.sql.exec('UPDATE players SET sm=?, sp=r', month()) }
    // friends: ok is 0 while a waits for b to accept. wa and wb count the friendly games each has won
    this.sql.exec('CREATE TABLE IF NOT EXISTS friends(a TEXT NOT NULL, b TEXT NOT NULL, ok INT NOT NULL, t INT NOT NULL, wa INT NOT NULL DEFAULT 0, wb INT NOT NULL DEFAULT 0, PRIMARY KEY(a,b))');
    if (!this.sql.exec('PRAGMA table_info(players)').toArray().some(c => c.name === 'fc')) this.sql.exec("ALTER TABLE players ADD COLUMN fc TEXT NOT NULL DEFAULT ''");
    if (!this.sql.exec('PRAGMA table_info(matches)').toArray().some(c => c.name === 'f')) this.sql.exec('ALTER TABLE matches ADD COLUMN f INT NOT NULL DEFAULT 0');
    // wk: what a friend needs to watch this match: the key, the first six characters of each seat, who picks first, and the kind of match
    if (!this.sql.exec('PRAGMA table_info(matches)').toArray().some(c => c.name === 'wk')) this.sql.exec("ALTER TABLE matches ADD COLUMN wk TEXT NOT NULL DEFAULT ''");
    // trades: a gives card g (rated gr, spot gs) for any card at spot s rated mn or better. f: only this friend may answer. st: 0 open, 1 traded, 2 taken back or expired.
    // b answered with card c. da and db: each side has written the result down
    this.sql.exec("CREATE TABLE IF NOT EXISTS trades(id TEXT PRIMARY KEY, a TEXT NOT NULL, g INT NOT NULL, gr INT NOT NULL, gs INT NOT NULL DEFAULT 0, s INT NOT NULL, mn INT NOT NULL, f TEXT NOT NULL DEFAULT '', t INT NOT NULL, st INT NOT NULL DEFAULT 0, b TEXT NOT NULL DEFAULT '', c INT NOT NULL DEFAULT 0, bt INT NOT NULL DEFAULT 0, da INT NOT NULL DEFAULT 0, db INT NOT NULL DEFAULT 0)");
    this.sql.exec('CREATE TABLE IF NOT EXISTS cups(id TEXT PRIMARY KEY, t INT NOT NULL, st INT NOT NULL, s TEXT NOT NULL)');
  }
  at(w) { return w.deserializeAttachment() || {} }
  live() { return this.ctx.getWebSockets().filter(w => w.readyState === 1 && !this.at(w).gone) }
  tell(w, o) { try { w.send(JSON.stringify(o)) } catch (e) {} }
  // a new month pulls everyone's rating a little toward the middle, the first time they are looked up
  row(id) {
    const p = this.sql.exec('SELECT * FROM players WHERE id=?', id).toArray()[0], now = month(); if (!p || p.sm === now) return p;
    const r = p.sm ? 1000 + (p.r - 1000) * .75 : p.r, played = p.sm && p.sw + p.sl > 0;
    this.sql.exec('UPDATE players SET r=?, sm=?, sw=0, sl=0, sp=?, lt=?, lm=? WHERE id=?', r, now, r, played ? p.sp : p.lt, played ? p.sm : p.lm, id);
    return this.sql.exec('SELECT * FROM players WHERE id=?', id).toArray()[0];
  }
  card(p) {
    const n = p.w + p.l, k = n ? this.sql.exec('SELECT COUNT(*) c FROM players WHERE w+l>0 AND sm=? AND r>?', p.sm, p.r).one().c + 1 : 0;
    return { name: p.name, r: Math.round(p.r), w: p.w, l: p.l, rank: k, pl: p.pl, st: p.st, pk: Math.round(p.pk), sm: p.sm, sw: p.sw, sl: p.sl, lt: Math.round(p.lt), lm: p.lm, cu: p.cu };
  }
  // how many are online, and how many of them are waiting for a match right now
  count() { const L = this.live().filter(w => this.at(w).id && !this.at(w).b), n = L.length, q = L.filter(w => this.at(w).q).length; for (const w of L) this.tell(w, { on: n, w: q - (this.at(w).q ? 1 : 0) }) }
  async fetch(req) {
    if (this.live().length > 2000) return new Response('Busy', { status: 503 });
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server); server.serializeAttachment({ g: req.headers.get('x-near') || '' });
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > 200) return ws.close(1009, 'too big');
    const now = Date.now(); let r = this.rate.get(ws); if (!r || now - r.t > 1000) this.rate.set(ws, r = { t: now, n: 0 }); if (++r.n > 8) return;
    let m; try { m = JSON.parse(msg) } catch (e) { return } if (!m || typeof m !== 'object') return;
    const at = this.at(ws);
    if (!at.id) {
      if (typeof m.k !== 'string' || !/^[a-f0-9]{32}$/.test(m.k)) return ws.close(4000, 'key');
      const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nh:' + m.k)), id = Array.from(new Uint8Array(h).slice(0, 16), b => b.toString(16).padStart(2, '0')).join('');
      if (!this.row(id)) this.sql.exec('INSERT OR IGNORE INTO players(id,name,r,w,l,t,sm,sp) VALUES(?,?,1000,0,0,?,?,1000)', id, newName(), now, month());
      for (const w of this.live()) if (w !== ws && this.at(w).id === id) { w.serializeAttachment({ gone: 1 }); try { w.close(4001, 'replaced') } catch (e) {} }
      ws.serializeAttachment({ id, q: 0, g: at.g, b: m.b === 1 ? 1 : 0, p: 0 }); this.tell(ws, { me: this.card(this.row(id)) }); if (m.f === 1) { this.pals(ws); this.palsNear(id) }
      if (m.b === 1) return; this.top(ws); const c = this.cupOf(id); if (c) this.cupTell(c); return this.count();
    }
    // m: 'q99' and 'q80' go straight to kickoff with every player rated 99 or 80, 'draft' picks teams first. Phones with an older copy of the game send neither and always draft
    if (m.a === 'find') { ws.serializeAttachment({ id: at.id, g: at.g, b: 0, p: at.p, q: at.q || now, m: MODES.includes(m.m) ? m.m : '' }); await this.pair(ws); return this.count() }
    if (m.a === 'stop') { ws.serializeAttachment({ id: at.id, g: at.g, b: at.b, p: at.p, q: 0 }); return this.count() }
    if (m.a === 'again') return this.again(ws, at, m, now);
    // the game stays connected in the background for people with friends, so friends can see each other. It is not counted as looking for a game
    if (m.a === 'bg' || m.a === 'fg') { ws.serializeAttachment({ ...at, q: 0, b: m.a === 'bg' ? 1 : 0, p: 0 }); if (at.p) this.palsNear(at.id); if (m.a === 'fg') this.top(ws); return this.count() }
    if (m.a === 'st') { const p = [0, 1, 2].includes(m.p) ? m.p : 0; if (p !== (at.p || 0)) { ws.serializeAttachment({ ...at, p }); this.palsNear(at.id) } return }
    if (typeof m.a === 'string' && /^t(po|mi|cx|dn|ls|kk)$/.test(m.a)) return this.trade(ws, at, m, now);
    if (typeof m.a === 'string' && /^f(ls|add|ok|no|inv|acc|dec|wat)$/.test(m.a)) return this.friend(ws, at, m, now);
    if (m.a === 'cup' || m.a === 'cupg' || m.a === 'cupr' || m.a === 'cupx') return this.cup(ws, at, m, now);
    if (m.a === 'top') { this.tell(ws, { me: this.card(this.row(at.id)) }); return this.top(ws) }
    // three bot games set the starting rating, once, before any ranked game. The top tiers have to be earned against people
    if (m.a === 'place') { if (Number.isInteger(m.r)) this.sql.exec('UPDATE players SET r=?, pl=1 WHERE id=? AND pl=0 AND w+l=0', Math.min(1200, Math.max(800, m.r)), at.id); return this.tell(ws, { me: this.card(this.row(at.id)) }) }
    // a game against a bot, sent again until we answer, so it is counted once by its own number. Bots can carry a player to 1200 and no further
    if (m.a === 'bot') {
      if (!/^[a-f0-9]{16}$/.test(m.i) || !Number.isInteger(m.r) || ![0, .5, 1].includes(m.s)) return;
      const p = this.row(at.id); if (!p) return; let d = 0; const id = at.id.slice(0, 12) + m.i;
      this.sql.exec('DELETE FROM bots WHERE t<?', now - 14 * 864e5);
      const n = this.sql.exec('SELECT COUNT(*) c FROM bots WHERE p=? AND t>?', p.id, now - 864e5).one().c;
      if (!this.sql.exec('SELECT id FROM bots WHERE id=?', id).toArray().length) {
        this.sql.exec('INSERT INTO bots VALUES(?,?,?)', id, p.id, now);
        if (n < 60 && p.r < 1200) {
          const b = Math.min(1700, Math.max(700, m.r)), x = Math.min(1200, Math.max(100, p.r + 24 * (m.s - 1 / (1 + 10 ** ((b - p.r) / 400)))));
          this.sql.exec('UPDATE players SET r=?, pl=1, t=? WHERE id=?', x, now, p.id); d = Math.round(x) - Math.round(p.r);
        }
      }
      return this.tell(ws, { me: this.card(this.row(p.id)), bk: m.i, d });
    }
    // the player asked for everything about them to be deleted
    if (m.a === 'forget') { this.sql.exec('DELETE FROM players WHERE id=?', at.id); this.sql.exec('DELETE FROM matches WHERE a=? OR b=?', at.id, at.id); this.sql.exec('DELETE FROM bots WHERE p=?', at.id); this.sql.exec('DELETE FROM friends WHERE a=? OR b=?', at.id, at.id); this.sql.exec('DELETE FROM trades WHERE a=? AND st<>1', at.id); this.sql.exec("UPDATE trades SET a='', da=1 WHERE a=?", at.id); this.sql.exec("UPDATE trades SET b='', db=1 WHERE b=?", at.id); this.sql.exec('DELETE FROM trades WHERE da=1 AND (db=1 OR st=2)'); { const c = this.cupOf(at.id); if (c) this.cupQuit(c, at.id) } this.tell(ws, { bye: 1 }); ws.serializeAttachment({ gone: 1 }); try { ws.close(4002, 'deleted') } catch (e) {} return this.count() }
    if (m.a === 'name') { this.sql.exec('UPDATE players SET name=? WHERE id=?', newName(), at.id); return this.tell(ws, { me: this.card(this.row(at.id)) }) }
  }
  top(ws) { this.tell(ws, { top: this.sql.exec('SELECT name,r,w,l FROM players WHERE w+l>0 AND sm=? ORDER BY r DESC, w DESC LIMIT 25', month()).toArray().map(p => [p.name, Math.round(p.r), p.w, p.l]) }) }
  // the closest rating in the waiting line, and someone who wants the same kind of match before anyone else
  async pair(ws) {
    const mine = this.at(ws), me = this.row(mine.id), fast = m => m && m !== 'draft' && m !== 'mt', off = x => { const o = this.at(x.w).m; return o === mine.m ? 0 : fast(o) && fast(mine.m) ? 1 : 2 };
    const L = this.live().filter(w => w !== ws && this.at(w).q && this.at(w).id !== me.id).map(w => ({ w, p: this.row(this.at(w).id) })).filter(x => x.p).sort((a, b) => off(a) - off(b) || Math.abs(a.p.r - me.r) - Math.abs(b.p.r - me.r));
    if (!L.length) return;
    // two different wishes: whoever has waited longer gets theirs
    const o = L[0], om = this.at(o.w).m; // My Team needs a card lineup, so it is only played when both asked for it
    return this.open(o.w, o.p, ws, me, om !== mine.m && (om === 'mt' || mine.m === 'mt') ? (om === 'mt' ? mine.m : om) || 'draft' : om && mine.m ? om : 'draft');
  }
  async open(wa, a, wb, b, mode, cup, fr) {
    const id = hex(16), seats = [{ t: hex(12) }, { t: hex(12) }], ids = [a.id, b.id], W = [wa, wb], wk = hex(12), first = crypto.getRandomValues(new Uint8Array(1))[0] & 1;
    const spot = middle(this.at(wa).g, this.at(wb).g); W.forEach((w, p) => w.serializeAttachment({ id: ids[p], g: this.at(w).g, q: 0, p: 2 }));
    this.sql.exec('DELETE FROM matches WHERE t<?', Date.now() - 86400000); this.sql.exec('INSERT INTO matches(id,a,b,t,win,f,wk) VALUES(?,?,?,?,NULL,?,?)', id, ids[0], ids[1], Date.now(), fr ? 1 : 0, [wk, seats[0].t.slice(0, 6), seats[1].t.slice(0, 6), first, mode].join(':'));
    await this.env.ROOMS.get(this.env.ROOMS.idFromName(id), spot ? { locationHint: spot } : undefined).setup({ id, seats, wk, fr: fr ? 1 : 0 });
    const C = [this.card(a), this.card(b)];
    W.forEach((w, p) => this.tell(w, { m: { id, t: seats[p].t, f: p === first ? 1 : 0, md: mode, me: C[p], opp: C[1 - p], ...(cup ? { cup } : {}), ...(fr ? { fr: 1 } : {}) } }));
    return id;
  }
  // rematch: opens a new match once both players of a finished one have asked for it
  async again(ws, at, m, now) {
    if (typeof m.id !== 'string' || !/^[a-f0-9]{32}$/.test(m.id)) return;
    const g = this.sql.exec('SELECT * FROM matches WHERE id=?', m.id).toArray()[0]; if (!g || (g.a !== at.id && g.b !== at.id)) return;
    const them = g.a === at.id ? g.b : g.a, o = this.live().find(w => this.at(w).id === them), x = o && this.at(o);
    if (!o) return this.tell(ws, { rn: m.id });
    if (x.ag === m.id && now - x.at < 60000) { const a = this.row(them), b = this.row(at.id); if (a && b) { await this.open(o, a, ws, b, MODES.includes(m.m) ? m.m : 'draft'); return this.count() } }
    ws.serializeAttachment({ id: at.id, g: at.g, b: at.b, p: at.p, q: 0, ag: m.id, at: now }); this.tell(o, { ra: m.id });
  }
  // ---- card trades. The server only remembers who offered what; it never learns more about anyone than the made up name ----
  trades(w) {
    const id = this.at(w).id; this.sql.exec('UPDATE trades SET st=2 WHERE st=0 AND t<?', Date.now() - 7 * 864e5);
    this.tell(w, { tm: this.sql.exec('SELECT id,st,c FROM trades WHERE a=? AND da=0', id).toArray().map(x => [x.id, x.st, x.c]), tt: this.sql.exec('SELECT id,g,c FROM trades WHERE b=? AND st=1 AND db=0', id).toArray().map(x => [x.id, x.g, x.c]) });
  }
  trade(ws, at, m, now) {
    const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, one = i => typeof i === 'string' && /^[a-f0-9]{16}$/.test(i) ? this.sql.exec('SELECT * FROM trades WHERE id=?', i).toArray()[0] : null;
    if (m.a === 'tmi') return this.trades(ws);
    if (m.a === 'tls') return this.tell(ws, { tb: this.sql.exec("SELECT * FROM trades WHERE st=0 AND t>? AND a<>? AND (f='' OR f=?) ORDER BY f<>'' DESC, t DESC LIMIT 60", now - 7 * 864e5, at.id, at.id).toArray().map(x => { const p = this.row(x.a); return p ? [x.id, x.g, x.gr, x.s, x.mn, p.name, x.f ? 1 : 0] : null }).filter(Boolean) });
    if (m.a === 'tpo') {
      if (typeof m.i !== 'string' || !/^[a-f0-9]{16}$/.test(m.i) || !int(m.g, 0, 20000) || !int(m.gr, 55, 99) || !int(m.s, 0, 9) || !int(m.mn, Math.max(55, m.gr - 3), m.gr + 3)) return this.tell(ws, { te: 'fit' });
      if (one(m.i)) return this.trades(ws);
      if (this.sql.exec('SELECT COUNT(*) c FROM trades WHERE a=? AND st=0', at.id).one().c >= 5) return this.tell(ws, { te: 'full' });
      let f = ''; if (m.f !== undefined) { const o = typeof m.f === 'string' && this.sql.exec('SELECT id FROM players WHERE fc=?', m.f).toArray()[0], k = o && this.pal(at.id, o.id); if (!k || !k.ok) return this.tell(ws, { te: 'fit' }); f = o.id }
      this.sql.exec('INSERT INTO trades(id,a,g,gr,s,mn,f,t) VALUES(?,?,?,?,?,?,?,?)', m.i, at.id, m.g, m.gr, m.s, m.mn, f, now); return this.trades(ws);
    }
    const x = one(m.i); if (!x) return this.trades(ws);
    if (m.a === 'tcx') { if (x.a === at.id) this.sql.exec('UPDATE trades SET st=2 WHERE id=? AND st=0', x.id); return this.trades(ws) }
    if (m.a === 'tdn') { if (!x.st) return; this.sql.exec(x.a === at.id ? 'UPDATE trades SET da=1 WHERE id=?' : x.b === at.id ? 'UPDATE trades SET db=1 WHERE id=?' : 'UPDATE trades SET st=st WHERE id=?', x.id); this.sql.exec('DELETE FROM trades WHERE id=? AND da=1 AND (db=1 OR st=2)', x.id); return }
    // answering an offer: first come, first served, ten a day
    if (x.st === 1 && x.b === at.id) return this.trades(ws);
    if (x.st || x.t < now - 7 * 864e5) return this.tell(ws, { te: 'gone' });
    if (x.a === at.id || x.f && x.f !== at.id || !int(m.c, 0, 20000) || m.c === x.g || !int(m.r, x.mn, x.gr + 3)) return this.tell(ws, { te: 'fit' });
    let d = at.td && at.td[0] === Math.floor(now / 864e5) ? at.td[1] : 0; if (d >= 10) return this.tell(ws, { te: 'day' });
    this.sql.exec('UPDATE trades SET st=1, b=?, c=?, bt=? WHERE id=? AND st=0', at.id, m.c, now, x.id); ws.serializeAttachment({ ...at, td: [Math.floor(now / 864e5), d + 1] });
    this.trades(ws); const o = this.sock(x.a); if (o) this.trades(o);
  }
  // ---- friends. You add someone with the code they give you, and nothing is shared until they accept ----
  code(p) { if (p.fc) return p.fc; const A = 'BCDFGHJKMNPQRTVWXZ23456789'; for (let i = 0; i < 9; i++) { const c = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => A[b % 26]).join(''); if (!this.sql.exec('SELECT 1 FROM players WHERE fc=?', c).toArray().length) { this.sql.exec('UPDATE players SET fc=? WHERE id=?', c, p.id); return c } } return '' }
  pal(a, b) { return this.sql.exec('SELECT * FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)', a, b, b, a).toArray()[0] }
  sock(id) { return this.live().find(w => this.at(w).id === id) }
  pals(ws) {
    const id = this.at(ws).id, me = this.row(id); if (!me) return;
    const L = this.sql.exec('SELECT * FROM friends WHERE a=? OR b=? ORDER BY t DESC LIMIT 80', id, id).toArray().map(f => { const o = this.row(f.a === id ? f.b : f.a); if (!o) return null; const w = f.ok ? this.sock(o.id) : null; return [this.code(o), o.name, f.ok ? Math.round(o.r) : 0, f.ok ? 0 : f.a === id ? 2 : 1, w ? 1 + (this.at(w).p || 0) : 0, ...(f.a === id ? [f.wa, f.wb] : [f.wb, f.wa])] }).filter(Boolean);
    this.tell(ws, { fc: this.code(me), fr: L });
  }
  palsNear(id) { for (const f of this.sql.exec('SELECT * FROM friends WHERE ok=1 AND (a=? OR b=?)', id, id).toArray()) { const w = this.sock(f.a === id ? f.b : f.a); if (w) this.pals(w) } }
  async friend(ws, at, m, now) {
    if (m.a === 'fls') return this.pals(ws);
    if (typeof m.c !== 'string' || !/^[B-Z2-9]{6}$/.test(m.c)) return this.tell(ws, { fe: 'none' });
    const o = this.sql.exec('SELECT * FROM players WHERE fc=?', m.c).toArray()[0]; if (!o || o.id === at.id) return this.tell(ws, { fe: o ? 'you' : 'none' });
    const f = this.pal(at.id, o.id), ow = this.sock(o.id), both = () => { this.pals(ws); if (ow) this.pals(ow) };
    if (m.a === 'fadd') {
      if (f) { if (!f.ok && f.b === at.id) this.sql.exec('UPDATE friends SET ok=1 WHERE a=? AND b=?', f.a, f.b); return both() }
      const n = id => this.sql.exec('SELECT COUNT(*) c FROM friends WHERE a=? OR b=?', id, id).one().c; if (n(at.id) >= 60 || n(o.id) >= 60) return this.tell(ws, { fe: 'full' });
      this.sql.exec('INSERT INTO friends(a,b,ok,t) VALUES(?,?,0,?)', at.id, o.id, now); return both();
    }
    if (!f) return this.pals(ws);
    if (m.a === 'fok') { if (f.b === at.id) this.sql.exec('UPDATE friends SET ok=1 WHERE a=? AND b=?', f.a, f.b); return both() }
    if (m.a === 'fno') { this.sql.exec('DELETE FROM friends WHERE a=? AND b=?', f.a, f.b); return both() }
    if (!f.ok) return;
    if (m.a === 'finv') {
      if (!ow || this.at(ow).p === 2) return this.tell(ws, { fi: 'busy', c: m.c });
      const mode = MODES.includes(m.m) ? m.m : 'quick'; ws.serializeAttachment({ ...at, iv: [o.id, mode, now] });
      const me = this.row(at.id); this.tell(ow, { inv: [this.code(me), me.name, mode] }); return;
    }
    // watch a friend's game. Only accepted friends, and only while that game is on
    if (m.a === 'fwat') {
      const g = ow && this.at(ow).p === 2 && this.sql.exec("SELECT * FROM matches WHERE (a=? OR b=?) AND win IS NULL AND wk<>'' AND t>? ORDER BY t DESC LIMIT 1", o.id, o.id, now - 36e5).toArray()[0];
      if (!g) return this.tell(ws, { fi: 'nw', c: m.c });
      const [k, sa, sb, first, md] = g.wk.split(':'), i = g.a === o.id ? 0 : 1, x = this.row(i ? g.a : g.b);
      return this.tell(ws, { wt: { id: g.id, k, s: i ? sb : sa, f: +first === i ? 1 : 0, md, n: [o.name, x ? x.name : 'Player'] } });
    }
    // accept and decline only work while the other person is still asking
    const x = ow && this.at(ow), live_ = x && Array.isArray(x.iv) && x.iv[0] === at.id && now - x.iv[2] < 45000;
    if (!live_) { if (m.a === 'facc') this.tell(ws, { fi: 'late', c: m.c }); return }
    ow.serializeAttachment({ ...x, iv: 0 });
    if (m.a === 'fdec') return this.tell(ow, { fi: 'no', c: this.code(this.row(at.id)) });
    await this.open(ow, this.row(o.id), ws, this.row(at.id), x.iv[1], 0, 1); this.palsNear(at.id); this.palsNear(o.id); return this.count();
  }

  // ---- online playoffs: eight seats, three rounds. People first, bots in any empty seat ----
  // c.P: seats [player id or '', name, rating]. c.M: seven games in order [seat, seat, winner, score, match id, time it was set, ready]
  save(c) { this.sql.exec('INSERT OR REPLACE INTO cups VALUES(?,?,?,?)', c.id, c.t, c.st, JSON.stringify(c)) }
  cups(st) { return this.sql.exec('SELECT s FROM cups WHERE st=?', st).toArray().map(r => JSON.parse(r.s)) }
  cupOf(id) { return [...this.cups(0), ...this.cups(1)].find(c => c.P.some(p => p[0] === id && !p[3])) }
  cupView(c, id) { return { id: c.id, st: c.st, in: c.st ? 0 : Math.max(0, Math.ceil((c.t + CUPWAIT - Date.now()) / 1000)), you: c.P.findIndex(p => p[0] === id), P: c.P.map(p => [p[1], Math.round(p[2]), p[0] ? 0 : 1]), M: c.M.map(g => [g[0], g[1], g[2], g[3], g[6]]) } }
  cupTell(c) { for (const w of this.live()) { const id = this.at(w).id; if (id && c.P.some(p => p[0] === id && !p[3])) this.tell(w, { cup: this.cupView(c, id) }) } }
  async cup(ws, at, m, now) {
    const p = this.row(at.id); if (!p) return; let c = this.cupOf(at.id);
    if (m.a === 'cupx') { if (c) this.cupQuit(c, at.id); return this.tell(ws, { cup: null }) }
    if (m.a === 'cup') {
      ws.serializeAttachment({ id: at.id, g: at.g, b: at.b, p: at.p, q: 0 });
      if (c && c.st) { const s = c.P.findIndex(x => x[0] === at.id); if (c.M.some(g => g[2] >= 0 && g[2] !== s && (g[0] === s || g[1] === s))) { c.P[s][3] = 1; this.save(c); c = null } }
      if (!c) { c = this.cups(0).find(c => c.P.length < 8) || { id: hex(8), t: now, st: 0, P: [], M: [] }; c.P.push([p.id, p.name, p.r]); if (c.P.length === 8) this.cupStart(c); else this.save(c) }
      this.cupTell(c); this.count(); return this.ctx.storage.setAlarm(Date.now() + 1000);
    }
    if (!c || c.st !== 1 || m.id !== c.id) return this.tell(ws, { cup: c ? this.cupView(c, at.id) : null });
    const s = c.P.findIndex(x => x[0] === at.id), k = c.M.findIndex(g => g[2] < 0 && (g[0] === s || g[1] === s)), g = c.M[k]; if (!g || g[0] < 0 || g[1] < 0) return;
    const o = c.P[g[0] === s ? g[1] : g[0]];
    if (m.a === 'cupg') {
      if (!o[0]) return; const bit = g[0] === s ? 1 : 2; g[6] |= bit; if (!g[7]) g[7] = now;
      const ow = this.live().find(w => this.at(w).id === o[0]);
      if (g[6] === 3 && ow && !g[4]) { const b = this.row(o[0]); if (b) { g[4] = await this.open(ow, b, ws, p, 'quick', c.id); g[8] = g[0] === s ? 1 : 0 } }
      this.save(c); return this.cupTell(c);
    }
    // a game against a bot is played on the player's own phone
    if (m.a === 'cupr' && !o[0] && [0, 1].includes(m.s)) { const sc = Array.isArray(m.sc) && m.sc.length === 2 && m.sc.every(v => Number.isInteger(v) && v >= 0 && v < 200) ? m.sc : [0, 0]; this.cupWin(c, k, m.s ? s : g[0] === s ? g[1] : g[0], g[0] === s ? sc : [sc[1], sc[0]]) }
  }
  cupStart(c) {
    const base = c.P.reduce((a, p) => a + p[2], 0) / c.P.length, names = BOTS.slice().sort(() => RND() - .5);
    for (let i = 0; c.P.length < 8; i++) c.P.push(['', 'Bot ' + names[i], Math.min(1600, Math.max(750, base + (RND() - .4) * 330))]);
    const o = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => RND() - .5); c.P = o.map(i => c.P[i]);
    c.st = 1; c.t = Date.now(); c.M = [0, 1, 2, 3, 4, 5, 6].map(k => k < 4 ? [k * 2, k * 2 + 1, -1, 0, '', c.t, 0] : [-1, -1, -1, 0, '', 0, 0]); this.cupBots(c)
  }
  cupBots(c) { // two bots settle it right away
    for (let k = 0; k < 7; k++) { const g = c.M[k]; if (g[2] >= 0 || g[0] < 0 || g[1] < 0 || c.P[g[0]][0] || c.P[g[1]][0]) continue; const e = 1 / (1 + 10 ** ((c.P[g[1]][2] - c.P[g[0]][2]) / 400)), a = RND() < e, hi = [14, 17, 20, 21, 24, 28][RND() * 6 | 0], lo = [0, 3, 7, 10, 13][RND() * 5 | 0]; this.cupPut(c, k, a ? g[0] : g[1], a ? [hi, lo] : [lo, hi]) }
    this.save(c);
  }
  cupPut(c, k, w, sc) { const g = c.M[k]; g[2] = w; g[3] = sc; if (k === 6) { c.st = 2; if (c.P[w][0]) this.sql.exec('UPDATE players SET cu=cu+1 WHERE id=?', c.P[w][0]); return } const n = c.M[4 + (k >> 1)]; n[k & 1] = w; n[5] = Date.now() }
  cupWin(c, k, w, sc) { this.cupPut(c, k, w, sc); if (c.st === 1) this.cupBots(c); this.save(c); this.cupTell(c) }
  cupMatch(id, win) { for (const c of this.cups(1)) { const k = c.M.findIndex(g => g[4] === id && g[2] < 0); if (k < 0) continue; const g = c.M[k], a = win === 0 || win === 1 ? win : RND() < .5 ? 0 : 1; return this.cupWin(c, k, g[a === 0 ? (g[8] ? 1 : 0) : (g[8] ? 0 : 1)], 0) } }
  cupQuit(c, id) {
    const s = c.P.findIndex(p => p[0] === id); if (s < 0) return;
    if (!c.st) { c.P.splice(s, 1); if (c.P.length) this.save(c); else this.sql.exec('DELETE FROM cups WHERE id=?', c.id); return this.cupTell(c) }
    c.P[s][3] = 1; const k = c.M.findIndex(g => g[2] < 0 && (g[0] === s || g[1] === s)), g = c.M[k]; if (g && g[0] >= 0 && g[1] >= 0) this.cupWin(c, k, g[0] === s ? g[1] : g[0], 0); else if (g) { c.P[s][0] = ''; this.cupBots(c); this.save(c); this.cupTell(c) } else this.save(c);
  }
  // once a second while anyone is gathering, otherwise now and then: start full lines, and move past people who walked away
  async alarm() {
    const now = Date.now(); for (const c of this.cups(0)) if (now - c.t >= CUPWAIT) { this.cupStart(c); this.cupTell(c) }
    for (const c of this.cups(1)) for (let k = 0; k < 7; k++) {
      const g = c.M[k]; if (g[2] >= 0 || g[0] < 0 || g[1] < 0) continue; const age = now - g[5];
      if (!g[4] && (g[6] === 1 || g[6] === 2) && now - g[7] > CUPSHOW) { this.cupWin(c, k, g[6] === 1 ? g[0] : g[1], 0); break }
      if (age > CUPMAX) { const a = c.P[g[0]][0] ? 1 : 0; this.cupWin(c, k, g[a], 0); break }
    }
    this.sql.exec('DELETE FROM cups WHERE t<?', now - 3 * 36e5);
    if (this.cups(0).length) return this.ctx.storage.setAlarm(now + 1000); if (this.cups(1).length) return this.ctx.storage.setAlarm(now + 10000);
  }
  // called by the match room only. win: 0 or 1 for the seat that won, .5 for a tie, null when it does not count
  finish(id, win) {
    const m = this.sql.exec('SELECT * FROM matches WHERE id=?', id).toArray()[0], none = [{ void: 1 }, { void: 1 }];
    if (m) this.cupMatch(id, win);
    if (!m || m.win !== null || win === null) return none;
    // a game between friends never moves a rating. It only goes in their own record
    if (m.f) {
      this.sql.exec('UPDATE matches SET win=? WHERE id=?', win, id); const f = this.pal(m.a, m.b); if (f && win !== .5) { const aw = (win === 0) === (f.a === m.a); this.sql.exec(`UPDATE friends SET ${aw ? 'wa=wa+1' : 'wb=wb+1'} WHERE a=? AND b=?`, f.a, f.b) }
      const g = this.pal(m.a, m.b); return [m.a, m.b].map((q, i) => { const p = this.row(q), h = g ? g.a === q ? [g.wa, g.wb] : [g.wb, g.wa] : [0, 0]; return p ? { win: win === .5 ? .5 : win === i ? 1 : 0, d: 0, fr: h, me: this.card(p) } : { void: 1 } });
    }
    const a = this.row(m.a), b = this.row(m.b); if (!a || !b) return none;
    // the same two people can only move the rankings a few times a day
    const n = this.sql.exec('SELECT COUNT(*) c FROM matches WHERE win IS NOT NULL AND t>? AND ((a=? AND b=?) OR (a=? AND b=?))', Date.now() - 86400000, m.a, m.b, m.b, m.a).one().c, counts = n < 4;
    const s = win === 0 ? 1 : win === 1 ? 0 : .5, ex = 1 / (1 + 10 ** ((b.r - a.r) / 400)), K = p => p.w + p.l < 10 ? 48 : 28;
    const d = counts ? [K(a) * (s - ex), K(b) * (ex - s)] : [0, 0];
    this.sql.exec('UPDATE matches SET win=? WHERE id=?', win, id);
    if (counts) [a, b].forEach((p, i) => { const x = i ? 1 - s : s; this.sql.exec('UPDATE players SET r=MAX(100,r+?), w=w+?, l=l+?, t=?, st=CASE WHEN ?=1 THEN st+1 WHEN ?=0 THEN 0 ELSE st END, pk=MAX(pk,r+?), sp=MAX(sp,r+?), sw=sw+?, sl=sl+? WHERE id=?', d[i], x === 1 ? 1 : 0, x === 0 ? 1 : 0, Date.now(), x, x, d[i], d[i], x === 1 ? 1 : 0, x === 0 ? 1 : 0, p.id) });
    // anyone already back on the rankings page sees the new number there too
    for (const w of this.live()) { const id = this.at(w).id; if (id === a.id || id === b.id) { this.tell(w, { me: this.card(this.row(id)) }); this.top(w) } }
    return [a, b].map((p, i) => { const x = i ? 1 - s : s, c = this.card(this.row(p.id)); return { win: x, d: c.r - Math.round(p.r), same: counts ? 0 : 1, me: c } });
  }
  webSocketClose(ws, code) { this.rate.delete(ws); const id = this.at(ws).id; ws.serializeAttachment({ gone: 1 }); try { ws.close(code >= 3000 && code < 5000 ? code : 1000) } catch (e) {} if (id && !this.sock(id)) this.palsNear(id); this.count() }
  webSocketError(ws) { this.rate.delete(ws); const id = this.at(ws).id; ws.serializeAttachment({ gone: 1 }); if (id && !this.sock(id)) this.palsNear(id); this.count() }
}
