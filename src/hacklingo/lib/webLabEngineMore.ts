import type { WebRoomId } from '@/hacklingo/data/web-rooms';
import type { LabRequest, LabResponse, WebSession } from './webLabEngine';

type Reply = (status: number, data: Record<string, unknown>, exploit?: boolean) => LabResponse;
const text = (body: Record<string, unknown>, key: string) => typeof body[key] === 'string' ? body[key] as string : '';
const b64 = (value: unknown) => btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
function unb64(part: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch { return null; }
}

/** Fixed, invented accounts and tokens of the newer practice sites. */
export const moreFixtures = {
  resetCodes: { nino: 'N-4471', luka: 'L-9038' } as Record<string, string>,
  otp: { nino: '481516' } as Record<string, string>,
  memberToken: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'nino', role: 'member' })}.c2lnLW5pbm8tbGFi`,
  forgedToken: `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: 'nino', role: 'admin' })}.`,
  uploads: { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', txt: 'text/plain' } as Record<string, string>,
  served: { html: 'text/html', htm: 'text/html', svg: 'image/svg+xml', js: 'text/javascript', php: 'application/x-php' } as Record<string, string>,
  panel: [{ username: 'operator', password: 'Op-Lab-2026', role: 'operator' }, { username: 'admin', password: 'admin', role: 'admin' }],
  members: [
    { id: 7, displayName: 'ნინო', bio: 'ვსწავლობ ვებ-უსაფრთხოებას', email: 'nino@socialpulse.lab', phone: '+995 555 00 00 07' },
    { id: 12, displayName: 'ლუკა', bio: 'ქსელების მოყვარული', email: 'luka@socialpulse.lab', phone: '+995 555 00 00 12' },
  ],
  prices: { keyboard: 249, headphones: 189 } as Record<string, number>,
};
const F = moreFixtures;

/** Requests of the newer practice sites. Returns null when the path is not one of them. */
export function executeMoreRequest(roomId: WebRoomId, _session: WebSession, req: LabRequest, secure: boolean, url: URL, reply: Reply, flag?: string): LabResponse | null {
  const post = () => req.method === 'POST' ? null : reply(405, { error: 'საჭიროა POST' });
  const get = () => req.method === 'GET' ? null : reply(405, { error: 'საჭიროა GET' });

  if (roomId === 'passport' && url.pathname === '/api/password/reset') {
    const wrong = post(); if (wrong) return wrong;
    const username = text(req.body, 'username'), code = text(req.body, 'code'), password = text(req.body, 'newPassword');
    if (!(username in F.resetCodes)) return reply(404, { error: 'ასეთი ანგარიში არ არსებობს' });
    if (password.length < 8) return reply(400, { error: 'ახალი პაროლი მინიმუმ 8 სიმბოლო უნდა იყოს' });
    const owner = Object.keys(F.resetCodes).find(name => F.resetCodes[name] === code);
    if (!owner) return reply(401, { error: 'აღდგენის კოდი არასწორია' });
    if (secure && owner !== username) return reply(403, { error: 'ეს კოდი სხვა ანგარიშისთვისაა გაცემული', defended: true });
    const exploit = owner !== username;
    return reply(200, { username, passwordChanged: true, codeIssuedTo: owner, ...(exploit ? { flag } : {}) }, exploit);
  }
  if (roomId === 'passport' && url.pathname === '/api/mfa/complete') {
    const wrong = post(); if (wrong) return wrong;
    const username = text(req.body, 'username'), otp = text(req.body, 'otp');
    if (!(username in F.otp)) return reply(404, { error: 'ასეთი ანგარიში არ არსებობს' });
    if (secure && Object.keys(req.body).some(key => key !== 'username' && key !== 'otp')) return reply(403, { error: 'მოთხოვნაში ზედმეტი ველია; კოდს მხოლოდ სერვერი ამოწმებს', defended: true });
    if (otp === F.otp[username]) return reply(200, { username, session: 'full', checkedBy: 'server' });
    if (!secure && req.body['mfaVerified'] === true) return reply(200, { username, session: 'full', checkedBy: 'client', flag: 'GEO{server_checks_the_code}' }, true);
    return reply(401, { error: 'ერთჯერადი კოდი არასწორია' });
  }
  if (roomId === 'tokendesk' && url.pathname === '/api/session/verify') {
    const wrong = post(); if (wrong) return wrong;
    const token = text(req.body, 'token');
    const [head = '', body = ''] = token.split('.');
    const header = unb64(head), payload = unb64(body);
    if (token.split('.').length !== 3 || !header || !payload) return reply(400, { error: 'ტოკენი სამი ნაწილისგან უნდა შედგებოდეს: სათაური.მონაცემი.ხელმოწერა' });
    if (token === F.memberToken) return reply(200, { user: payload['sub'], role: payload['role'], signature: 'valid' });
    if (String(header['alg']).toLowerCase() === 'none') {
      if (secure) return reply(403, { error: 'alg: none დაუშვებელია — ხელმოწერა სავალდებულოა', defended: true });
      const exploit = payload['role'] === 'admin';
      return reply(200, { user: payload['sub'], role: payload['role'], signature: 'not checked', ...(exploit ? { flag } : {}) }, exploit);
    }
    return reply(401, { error: 'ხელმოწერა არ ემთხვევა' });
  }
  if (roomId === 'filedrop' && url.pathname === '/api/upload') {
    const wrong = post(); if (wrong) return wrong;
    const filename = text(req.body, 'filename').trim(), contentType = text(req.body, 'contentType').trim();
    if (!filename || filename.length > 80 || /[\\/]/.test(filename)) return reply(400, { error: 'ფაილის სახელი: 1–80 სიმბოლო, დახრილი ხაზების გარეშე' });
    const ext = filename.toLowerCase().split('.').pop() ?? '';
    const allowed = Object.keys(F.uploads);
    if (secure && (!allowed.includes(ext) || F.uploads[ext] !== contentType)) return reply(403, { error: 'ბოლო გაფართოება და ფაილის ტიპი დაშვებულ სიას არ ემთხვევა', defended: true });
    if (!allowed.some(item => filename.toLowerCase().includes('.' + item))) return reply(400, { error: 'დაშვებულია მხოლოდ pdf, png, jpg და txt' });
    const servedAs = F.uploads[ext] ?? F.served[ext] ?? 'application/octet-stream';
    const exploit = ext in F.served;
    return reply(201, { stored: '/files/' + filename, servedAs, ...(exploit ? { flag } : {}) }, exploit);
  }
  if (roomId === 'linkgate' && url.pathname === '/api/login/continue') {
    const wrong = get(); if (wrong) return wrong;
    const next = url.searchParams.get('next') ?? '';
    if (!next) return reply(400, { error: 'საჭიროა next პარამეტრი' });
    const internal = next.startsWith('/') && !next.startsWith('//') && !next.includes('\\');
    if (secure && !internal) return reply(403, { error: 'გადამისამართება მხოლოდ ამ საიტის გვერდებზეა დაშვებული', defended: true });
    return reply(200, { loggedIn: 'nino', redirect: next, leavesSite: !internal, ...(!internal ? { flag } : {}) }, !internal);
  }
  if (roomId === 'routerpanel' && url.pathname === '/api/admin/login') {
    const wrong = post(); if (wrong) return wrong;
    const username = text(req.body, 'username'), password = text(req.body, 'password');
    const account = F.panel.find(item => item.username === username && item.password === password);
    if (!account) return reply(401, { error: 'მომხმარებელი ან პაროლი არასწორია' });
    const factory = account.username === 'admin';
    if (secure && factory) return reply(403, { error: 'ქარხნული პაროლი გამორთულია — ჯერ ახალი პაროლი უნდა დაყენდეს', defended: true });
    return reply(200, { username: account.username, role: account.role, factoryPassword: factory, ...(factory ? { flag } : {}) }, factory);
  }
  if (roomId === 'socialpulse' && /^\/api\/members\/\d+$/.test(url.pathname)) {
    const wrong = get(); if (wrong) return wrong;
    const member = F.members.find(item => String(item.id) === url.pathname.split('/')[3]);
    if (!member) return reply(404, { error: 'წევრი ვერ მოიძებნა' });
    const card = { id: member.id, displayName: member.displayName, bio: member.bio };
    if (url.searchParams.get('include') !== 'private') return reply(200, card);
    if (secure && member.id !== 7) return reply(403, { error: 'პირად ველებს მხოლოდ პროფილის მფლობელი ხედავს', defended: true });
    return reply(200, { ...card, email: member.email, phone: member.phone }, member.id !== 7);
  }
  if (roomId === 'shopmart' && url.pathname === '/api/cart/update') {
    const wrong = post(); if (wrong) return wrong;
    const price = F.prices[text(req.body, 'productId')], quantity = Number(req.body['quantity']);
    if (price === undefined || !Number.isInteger(quantity) || quantity === 0 || Math.abs(quantity) > 10) return reply(400, { error: 'პროდუქტი ან რაოდენობა არასწორია' });
    if (secure && quantity < 1) return reply(403, { error: 'რაოდენობა უნდა იყოს 1-დან 10-მდე', defended: true });
    return reply(200, { productId: text(req.body, 'productId'), quantity, total: price * quantity, ...(quantity < 0 ? { flag: 'GEO{count_must_be_positive}' } : {}) }, quantity < 0);
  }
  return null;
}
