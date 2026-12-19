// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { moreGuides } from '@/hacklingo/data/investigation-guides-more';
import { webRooms, type WebRoomId } from '@/hacklingo/data/web-rooms';
import { formRequest } from '@/hacklingo/components/web-labs/GenericTarget';
import { executeWebRequest, isDefenseProof, newWebSession } from '@/hacklingo/lib/webLabEngine';
import { moreFixtures } from '@/hacklingo/lib/webLabEngineMore';

const send = (room: WebRoomId, method: 'GET' | 'POST', path: string, body: Record<string, unknown>, secure: boolean) => executeWebRequest(room, newWebSession(), { method, path, body }, secure);

describe('second set of practice sites', () => {
  const rooms = webRooms.filter(room => room.site);
  it('adds five sites after the original ones', () => {
    expect(webRooms.slice(0, 2).map(room => room.id)).toEqual(['bankcorp', 'shopmart']);
    expect(rooms.map(room => room.id)).toEqual(['passport', 'tokendesk', 'filedrop', 'linkgate', 'routerpanel']);
  });
  for (const room of rooms) it(`${room.id}: the page works as written, has a lesson, hints and a flag that only the attack reveals`, () => {
    expect(room.story.length).toBeGreaterThan(40);
    expect(room.objective.length).toBeGreaterThan(40);
    expect(room.chapters).toHaveLength(4);
    for (const chapter of room.chapters) expect(chapter.blocks.length).toBeGreaterThanOrEqual(3);
    expect(room.hints).toHaveLength(3);
    expect(room.answers.length).toBeGreaterThan(0);
    expect(room.source.length).toBeGreaterThan(20);
    expect(room.fixedSource.length).toBeGreaterThan(20);
    const form = room.site!.forms[0]!;
    const normal = executeWebRequest(room.id, newWebSession(), formRequest(form, {}), false);
    expect(normal.status).toBeLessThan(400);
    expect(normal.exploit).toBe(false);
    expect(JSON.stringify(normal.data)).not.toContain(room.flag);
    const guide = Object.values(moreGuides).find(item => item.targetHost === room.host)!;
    const attack = send(room.id, guide.attack.method, guide.attack.path, JSON.parse(guide.attack.body), false);
    expect(attack.exploit).toBe(true);
    expect(attack.data['flag']).toBe(room.flag);
    const replay = send(room.id, guide.attack.method, guide.attack.path, JSON.parse(guide.attack.body), true);
    expect(replay.data['flag']).toBeUndefined();
    expect(isDefenseProof(room.id, replay, new Set([attack.signature]))).toBe(true);
  });
});

describe('rules of the new targets', () => {
  it('a reset code changes only the password of the account it was sent to', () => {
    const body = { username: 'luka', code: moreFixtures.resetCodes['nino'], newPassword: 'axali-paroli-1' };
    expect(send('passport', 'POST', '/api/password/reset', body, true).status).toBe(403);
    expect(send('passport', 'POST', '/api/password/reset', { ...body, code: 'X-0000' }, false).status).toBe(401);
  });
  it('a wrong one-time code is refused even when the request claims it was checked', () => {
    expect(send('passport', 'POST', '/api/mfa/complete', { username: 'nino', otp: '000000', mfaVerified: true }, true).status).toBe(403);
    expect(send('passport', 'POST', '/api/mfa/complete', { username: 'nino', otp: '000000' }, false).status).toBe(401);
  });
  it('an unsigned token is never accepted in the protected version', () => {
    expect(send('tokendesk', 'POST', '/api/session/verify', { token: moreFixtures.forgedToken }, true).status).toBe(403);
    expect(send('tokendesk', 'POST', '/api/session/verify', { token: moreFixtures.memberToken.replace('member', 'xember') }, false).status).not.toBe(200);
  });
  it('an upload is judged by its last extension and matching type', () => {
    expect(send('filedrop', 'POST', '/api/upload', { filename: 'a.pdf.svg', contentType: 'image/svg+xml' }, true).status).toBe(403);
    expect(send('filedrop', 'POST', '/api/upload', { filename: 'a.pdf', contentType: 'text/html' }, true).status).toBe(403);
    expect(send('filedrop', 'POST', '/api/upload', { filename: 'a.exe', contentType: 'application/pdf' }, false).status).toBe(400);
  });
  it('a redirect stays inside the site', () => {
    for (const next of ['//evil.test', 'https://evil.test', '/\\evil.test']) expect(send('linkgate', 'GET', `/api/login/continue?next=${encodeURIComponent(next)}`, {}, true).status).toBe(403);
  });
  it('private member fields are shown only to their owner', () => {
    expect(send('socialpulse', 'GET', '/api/members/12?include=private', {}, true).status).toBe(403);
    expect(send('socialpulse', 'GET', '/api/members/7?include=private', {}, true).data['email']).toBe('nino@socialpulse.lab');
    expect(send('socialpulse', 'GET', '/api/members/12', {}, false).data['email']).toBeUndefined();
  });
  it('a cart never takes a negative or zero count', () => {
    expect(send('shopmart', 'POST', '/api/cart/update', { productId: 'headphones', quantity: -1 }, true).status).toBe(403);
    expect(send('shopmart', 'POST', '/api/cart/update', { productId: 'headphones', quantity: 0 }, false).status).toBe(400);
  });
});
