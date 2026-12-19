import type { Database, SqlJsStatic } from 'sql.js';
import { getWebRoom, targetFixtures, type WebRoomId } from '@/hacklingo/data/web-rooms';
import { executeMoreRequest } from './webLabEngineMore';

export type LabRequest = { method: 'GET' | 'POST'; path: string; body: Record<string, unknown> };
export type LabResponse = { status: number; data: Record<string, unknown>; exploit: boolean; signature: string };
export type WebSession = { user: { id: number; username: string; role: string } | null; comments: string[]; transfers?: string[]; coupons?: string[]; credit?: number; profile?: { displayName: string; role: string } };
export const newWebSession = (): WebSession => ({ user: null, comments: [], transfers: [] });
const CATALOG: Record<string, number> = { keyboard: 249, headphones: 189 };
const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
export function createBankDatabase(SQL: SqlJsStatic) {
  const db = new SQL.Database();
  db.run('CREATE TABLE users (id INTEGER, username TEXT, password TEXT, role TEXT)');
  for (const u of targetFixtures.users) db.run('INSERT INTO users VALUES (?, ?, ?, ?)', [u.id, u.username, u.password, u.role]);
  return db;
}
export function normalizeLabPath(path: string) {
  const parts: string[] = [];
  for (const part of path.split('/')) {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
  }
  return '/' + parts.join('/');
}
export function requestSignature(req: LabRequest) { return JSON.stringify([req.method, req.path, req.body]); }
const stringField = (body: Record<string, unknown>, key: string) => typeof body[key] === 'string' ? body[key] as string : '';
export function executeWebRequest(roomId: WebRoomId, session: WebSession, req: LabRequest, secure: boolean, db?: Database): LabResponse {
  const room = getWebRoom(roomId);
  const signature = requestSignature(req);
  const reply = (status: number, data: Record<string, unknown>, exploit = false): LabResponse => ({ status, data, exploit, signature });
  const host = room?.host ?? (roomId === 'netdiag' ? 'netdiag.lab' : null);
  if (!host || !req.path.startsWith('/') || req.path.startsWith('//')) return reply(400, { error: 'მხოლოდ ლოკალური სასწავლო გზა' });
  let url: URL;
  try { url = new URL(req.path, `https://${host}`); } catch { return reply(400, { error: 'არასწორი მისამართი' }); }
  if (url.host !== host) return reply(400, { error: 'გარე მისამართი დაუშვებელია' });
  if (roomId === 'bankcorp' && url.pathname === '/api/login') {
    if (req.method !== 'POST') return reply(405, { error: 'საჭიროა POST' });
    session.user = null;
    if (!db) return reply(503, { error: 'SQLite ჯერ მზად არ არის' });
    const username = stringField(req.body, 'username'), password = stringField(req.body, 'password');
    const query = secure ? 'SELECT id, username, role FROM users WHERE username = ? AND password = ?' : `SELECT id, username, role FROM users WHERE username = '${username}' AND password = '${password}'`;
    let statement;
    try {
      statement = db.prepare(query);
      if (secure) statement.bind([username, password]);
      if (!statement.step()) return reply(401, { error: 'მომხმარებელი ან პაროლი არასწორია' });
      const row = statement.getAsObject();
      const user = { id: Number(row['id']), username: String(row['username']), role: String(row['role']) };
      session.user = user;
      const exactLogin = targetFixtures.users.some(u => u.username === username && u.password === password);
      const exploit = !secure && user.role === 'admin' && !exactLogin;
      return reply(200, { user, account: targetFixtures.bank.account, balance: targetFixtures.bank.balance }, exploit);
    } catch (error) {
      return reply(500, { error: 'SQL შეცდომა: ' + (error instanceof Error ? error.message : 'უცნობი'), query });
    } finally { statement?.free(); }
  }
  if (roomId === 'bankcorp' && url.pathname === '/api/logout') {
    if (req.method !== 'POST') return reply(405, { error: 'საჭიროა POST' });
    session.user = null;
    return reply(200, { loggedOut: true });
  }
  if (roomId === 'bankcorp' && url.pathname === '/api/reports/yearly') {
    if (req.method !== 'GET') return reply(405, { error: 'საჭიროა GET' });
    if (!session.user) return reply(401, { error: 'ანგარიშის სანახავად საჭიროა შესვლა' });
    if (session.user.role !== 'admin') return reply(403, { error: 'ანგარიში ხელმისაწვდომია მხოლოდ ადმინისტრატორისთვის' });
    return reply(200, { title: '2026 · შიდა აუდიტი', role: session.user.role, flag: room?.flag });
  }
  if (roomId === 'shopmart' && url.pathname.startsWith('/api/orders/')) {
    if (req.method !== 'GET') return reply(405, { error: 'საჭიროა GET' });
    const id = url.pathname.slice('/api/orders/'.length);
    const order = targetFixtures.orders.find(item => String(item.orderId) === id);
    if (!order) return reply(404, { error: 'შეკვეთა ვერ მოიძებნა' });
    if (secure && order.ownerId !== 7) return reply(403, { error: 'სხვის შეკვეთაზე წვდომა აკრძალულია' });
    const exploit = order.ownerId !== 7;
    return reply(200, { ...order, ...(exploit ? { flag: room?.flag } : {}) }, exploit);
  }
  if (roomId === 'socialpulse' && url.pathname === '/api/comments') {
    if (req.method === 'GET') return reply(200, { comments: session.comments });
    const text = stringField(req.body, 'text');
    if (!text.trim() || text.length > 3000) return reply(400, { error: 'კომენტარი: 1–3000 სიმბოლო' });
    session.comments.push(text);
    if (session.comments.length > 20) session.comments.shift();
    return reply(201, { comments: [...session.comments], rendering: secure ? 'textContent' : 'HTML' }, !secure && /<[a-z!/]/i.test(text));
  }
  if (roomId === 'vaultdesk' && url.pathname === '/api/file') {
    if (req.method !== 'GET') return reply(405, { error: 'საჭიროა GET' });
    const filename = url.searchParams.get('name') ?? '';
    if (filename.includes('\0')) return reply(400, { error: 'არასწორი სიმბოლო' });
    const path = normalizeLabPath('/srv/public/' + filename);
    if (secure && !path.startsWith('/srv/public/')) return reply(403, { error: 'ფაილი საჯარო დირექტორიის გარეთაა' });
    const content = targetFixtures.files[path];
    if (!content) return reply(404, { error: 'ფაილი ვერ მოიძებნა', path });
    const exploit = !path.startsWith('/srv/public/');
    return reply(200, { path, content, ...(exploit ? { flag: room?.flag } : {}) }, exploit);
  }
  if (roomId === 'shopmart' && url.pathname === '/api/checkout') {
    if (req.method !== 'POST') return reply(405, { error: 'საჭიროა POST' });
    const productId = stringField(req.body, 'productId');
    const catalog = CATALOG[productId];
    const quantity = Number(req.body['quantity'] ?? 1), price = Number(req.body['price']);
    if (catalog === undefined || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) return reply(400, { error: 'პროდუქტი ან რაოდენობა არასწორია' });
    if (secure && price !== catalog) return reply(403, { error: 'ფასი კატალოგს არ ემთხვევა', catalogPrice: catalog, defended: true });
    const charged = (secure ? catalog : Number.isFinite(price) ? price : catalog) * quantity;
    const exploit = charged !== catalog * quantity;
    return reply(201, { order: 'SM-' + (5000 + quantity), productId, catalogPrice: catalog, charged, ...(exploit ? { flag: 'GEO{server_owns_the_price}' } : {}) }, exploit);
  }
  if (roomId === 'socialpulse' && url.pathname === '/api/profile/email') {
    if (req.method !== 'POST') return reply(405, { error: 'საჭიროა POST' });
    const email = stringField(req.body, 'email'), origin = stringField(req.body, 'origin');
    if (!/^[^@\s]+@[^@\s]+$/.test(email)) return reply(400, { error: 'ელფოსტა არასწორია' });
    const foreign = origin !== 'https://socialpulse.lab';
    if (secure && foreign) return reply(403, { error: 'Origin არ ემთხვევა · CSRF ტოკენი აკლია', defended: true });
    return reply(200, { email, origin, updated: true, ...(foreign ? { flag: 'GEO{verify_the_origin}' } : {}) }, foreign);
  }
  if (roomId === 'bankcorp' && url.pathname === '/api/transfer') {
    if (req.method !== 'POST') return reply(405, { error: 'საჭიროა POST' });
    const tx = stringField(req.body, 'transactionId'), amount = Number(req.body['amount']);
    if (!/^TX-\d{4}$/.test(tx) || !(amount > 0 && amount <= 1000)) return reply(400, { error: 'ოპერაციის ID ან თანხა არასწორია' });
    const done = session.transfers ?? (session.transfers = []);
    const count = done.filter(id => id === tx).length;
    if (secure && count > 0) return reply(409, { error: 'ეს ოპერაცია უკვე შესრულებულია', transactionId: tx, defended: true });
    done.push(tx);
    const exploit = count > 0;
    return reply(201, { transactionId: tx, amount, transferCount: count + 1, ...(exploit ? { flag: 'GEO{one_id_one_transfer}' } : {}) }, exploit);
  }
  if (roomId === 'socialpulse' && url.pathname === '/api/profile/update') {
    if (req.method !== 'POST') return reply(405, { error: 'საჭიროა POST' });
    const displayName = stringField(req.body, 'displayName').trim();
    if (!displayName || displayName.length > 80) return reply(400, { error: 'სახელი: 1–80 სიმბოლო' });
    if (secure && Object.keys(req.body).some(key => key !== 'displayName')) return reply(403, { error: 'პროფილის პრივილეგირებული ველი დაუშვებელია', defended: true });
    const role = secure ? 'member' : stringField(req.body, 'role') || session.profile?.role || 'member';
    session.profile = { displayName, role };
    return reply(200, { ...session.profile, userId: 7 }, !secure && role !== 'member');
  }
  if (roomId === 'shopmart' && url.pathname === '/api/coupons/redeem') {
    if (req.method !== 'POST') return reply(405, { error: 'საჭიროა POST' });
    const code = stringField(req.body, 'code');
    const coupons: Record<string, number> = { WELCOME20: 20, FIRST10: 10 };
    const amount = coupons[code];
    if (amount === undefined) return reply(400, { error: 'უცნობი კუპონი' });
    const used = session.coupons ?? (session.coupons = []);
    const count = used.filter(item => item === code).length;
    if (secure && count > 0) return reply(409, { error: 'კუპონი უკვე გამოყენებულია', defended: true });
    used.push(code); session.credit = (session.credit ?? 0) + amount;
    return reply(200, { code, redemptions: count + 1, totalCredit: session.credit }, !secure && count > 0);
  }
  if (roomId === 'vaultdesk' && /^\/api\/documents\/[^/]+\/download$/.test(url.pathname)) {
    if (req.method !== 'GET') return reply(405, { error: 'საჭიროა GET' });
    const id = url.pathname.split('/')[3];
    const docs = [{ id: 'DOC-201', ownerId: 7, content: 'ნინოს სასწავლო ხელშეკრულება · 2026' }, { id: 'DOC-202', ownerId: 12, content: 'ლუკას შიდა აუდიტი · მხოლოდ მფლობელისთვის' }];
    const document = docs.find(item => item.id === id);
    if (!document) return reply(404, { error: 'დოკუმენტი ვერ მოიძებნა' });
    if (secure && document.ownerId !== 7) return reply(403, { error: 'ჩამოტვირთვა მხოლოდ მფლობელს შეუძლია', defended: true });
    return reply(200, { ...document }, !secure && document.ownerId !== 7);
  }
  if (roomId === 'netdiag' && url.pathname === '/api/fetch') {
    if (req.method !== 'POST') return reply(405, { error: 'საჭიროა POST' });
    const address = stringField(req.body, 'url');
    let destination: URL;
    try { destination = new URL(address); } catch { return reply(400, { error: 'URL არასწორია' }); }
    const allowed = destination.protocol === 'https:' && destination.hostname === 'status.partner.test' && (!destination.port || destination.port === '443') && !destination.username && !destination.password;
    if (secure && !allowed) return reply(403, { error: 'დანიშნულება დაშვებული სიის გარეთაა', defended: true });
    // Fixed fixtures only: this simulation never fetches any network destination.
    if (allowed && destination.pathname === '/health') return reply(200, { destination: address, content: 'partner: healthy', simulated: true });
    if (destination.protocol === 'http:' && destination.hostname === '127.0.0.1' && destination.pathname === '/admin') return reply(200, { destination: address, content: 'შიდა აუდიტი: INTERNAL-2026', simulated: true }, !secure);
    return reply(404, { error: 'ფიქსირებული სასწავლო რესურსი ვერ მოიძებნა' });
  }
  if (roomId === 'netdiag' && url.pathname === '/api/diagnostics') {
    if (req.method !== 'POST') return reply(405, { error: 'საჭიროა POST' });
    const target = stringField(req.body, 'target').trim();
    if (secure && !IPV4.test(target)) return reply(403, { error: 'დაშვებულია მხოლოდ IPv4 მისამართი', defended: true });
    const [ip = '', ...rest] = target.split(/[;&|`$]/);
    const ping = `PING ${ip.trim()}: 64 bytes ttl=64 time=0.42 ms`;
    const extra = rest.map(c => c.trim()).filter(Boolean);
    if (secure || extra.length === 0) return reply(200, { command: secure ? `spawn('ping', ['-c','1','${target}'])` : `ping -c 1 ${target}`, output: [ping] });
    const outputs = extra.map(c => c === 'id' ? 'uid=33(www-data) gid=33(www-data)' : c.startsWith('cat') ? 'audit: GEO{arguments_not_shell}' : `sh: ${c.split(' ')[0]}: სასწავლო გარემოში შეზღუდულია`);
    return reply(200, { command: `sh -c "ping -c 1 ${target}"`, output: [ping, ...outputs], flag: 'GEO{arguments_not_shell}' }, true);
  }
  return executeMoreRequest(roomId, session, req, secure, url, reply, room?.flag) ?? reply(404, { error: 'ეს სასწავლო რესურსი არ არსებობს' });
}
export function isDefenseProof(roomId: WebRoomId, response: LabResponse, priorAttacks: ReadonlySet<string>) {
  if (!priorAttacks.has(response.signature)) return false;
  if (response.data['defended'] === true) return true;
  return roomId === 'bankcorp' ? response.status === 401 : roomId === 'socialpulse' ? response.status === 201 && response.data['rendering'] === 'textContent' : response.status === 403;
}
