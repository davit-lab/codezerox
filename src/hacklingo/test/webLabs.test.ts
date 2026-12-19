// @vitest-environment node
import initSqlJs from 'sql.js';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Database } from 'sql.js';
import { createBankDatabase, executeWebRequest, isDefenseProof, newWebSession, normalizeLabPath } from '@/hacklingo/lib/webLabEngine';

let db: Database;
beforeAll(async () => { db = createBankDatabase(await initSqlJs()); });
const login = (username: string, password: string, secure = false) => executeWebRequest('bankcorp', newWebSession(), { method: 'POST', path: '/api/login', body: { username, password } }, secure, db);

describe('BankCorp SQL injection', () => {
  it('logs in a real user without a flag', () => {
    const r = login('nino', 'training123');
    expect(r.status).toBe(200);
    expect(r.exploit).toBe(false);
  });
  it('bypasses the password but requires a second request for the audit flag', () => {
    const session = newWebSession();
    const r = executeWebRequest('bankcorp', session, { method: 'POST', path: '/api/login', body: { username: "admin' -- ", password: 'wrong' } }, false, db);
    expect(r.status).toBe(200);
    expect(r.data['flag']).toBeUndefined();
    expect(executeWebRequest('bankcorp', session, { method: 'GET', path: '/api/reports/yearly', body: {} }, false, db).data['flag']).toBe('GEO{parameters_not_passwords}');
  });
  it('requires an authenticated administrator to read audit reports', () => {
    const session = newWebSession();
    const report = () => executeWebRequest('bankcorp', session, { method: 'GET', path: '/api/reports/yearly', body: {} }, false, db);
    expect(report().status).toBe(401);
    executeWebRequest('bankcorp', session, { method: 'POST', path: '/api/login', body: { username: 'nino', password: 'training123' } }, false, db);
    expect(report().status).toBe(403);
  });
  it('invalidates the authenticated session on logout', () => {
    const session = newWebSession();
    executeWebRequest('bankcorp', session, { method: 'POST', path: '/api/login', body: { username: "admin' -- ", password: 'wrong' } }, false, db);
    executeWebRequest('bankcorp', session, { method: 'POST', path: '/api/logout', body: {} }, false, db);
    expect(session.user).toBeNull();
    expect(executeWebRequest('bankcorp', session, { method: 'GET', path: '/api/reports/yearly', body: {} }, false, db).status).toBe(401);
  });
  it('reports SQL syntax errors from the real engine', () => {
    expect(login("'", 'x').status).toBe(500);
  });
  it('parameterized mode rejects the same payload but accepts real users', () => {
    const attack = login("admin' -- ", 'wrong');
    const fixed = login("admin' -- ", 'wrong', true);
    expect(fixed.status).toBe(401);
    expect(isDefenseProof('bankcorp', fixed, new Set([attack.signature]))).toBe(true);
    expect(login('nino', 'training123', true).status).toBe(200);
  });
});

describe('ShopMart IDOR', () => {
  const get = (id: number, secure: boolean) => executeWebRequest('shopmart', newWebSession(), { method: 'GET', path: `/api/orders/${id}`, body: {} }, secure);
  it('reads another owner order when vulnerable', () => {
    expect(get(1043, false).data['flag']).toBe('GEO{check_the_owner}');
    expect(get(1042, false).exploit).toBe(false);
  });
  it('returns 403 for a foreign order and 200 for own order when fixed', () => {
    expect(get(1043, true).status).toBe(403);
    expect(get(1042, true).status).toBe(200);
  });
});

describe('VaultDesk path traversal', () => {
  const read = (name: string, secure: boolean) => executeWebRequest('vaultdesk', newWebSession(), { method: 'GET', path: `/api/file?name=${encodeURIComponent(name)}`, body: {} }, secure);
  it('normalizes parent segments', () => {
    expect(normalizeLabPath('/srv/public/./../private/audit.txt')).toBe('/srv/private/audit.txt');
  });
  it('escapes the public folder when vulnerable', () => {
    expect(read('../private/audit.txt', false).data['flag']).toBe('GEO{keep_paths_inside}');
  });
  it('blocks traversal and allows public files when fixed', () => {
    expect(read('../private/audit.txt', true).status).toBe(403);
    expect(read('welcome.txt', true).status).toBe(200);
  });
});

describe('SocialPulse comments', () => {
  it('stores comments in order and reports the rendering mode', () => {
    const s = newWebSession();
    executeWebRequest('socialpulse', s, { method: 'POST', path: '/api/comments', body: { text: 'one' } }, false);
    const r = executeWebRequest('socialpulse', s, { method: 'POST', path: '/api/comments', body: { text: 'two' } }, true);
    expect(r.data['comments']).toEqual(['one', 'two']);
    expect(r.data['rendering']).toBe('textContent');
  });
  it('rejects external hosts', () => {
    expect(executeWebRequest('socialpulse', newWebSession(), { method: 'GET', path: '//evil.example/x', body: {} }, false).status).toBe(400);
  });
});
