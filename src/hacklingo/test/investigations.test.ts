// @vitest-environment node
import initSqlJs from 'sql.js';
import type { SqlJsStatic } from 'sql.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { investigations } from '@/hacklingo/data/investigations';
import { getInvestigationGuide, type RequestPreset } from '@/hacklingo/data/investigation-guides';
import { allLessons, findLesson } from '@/hacklingo/data/theory';
import { awardInvestigation, collectEvidence, emptyEvidence, emptyWallet, investigationReady, openInvestigationChest, reportCorrect } from '@/hacklingo/lib/academyEngine';
import { createBankDatabase, executeWebRequest, newWebSession } from '@/hacklingo/lib/webLabEngine';
let SQL: SqlJsStatic;
beforeAll(async () => { SQL = await initSqlJs(); });
describe('Complete investigation curriculum', () => {
  it('has unique working cases, each with its own presets, and resolves every linked lesson', () => {
    expect(investigations.length).toBeGreaterThanOrEqual(12);
    expect(investigations.slice(0, 2).map(item => item.id)).toEqual(['order-investigation', 'bank-login-investigation']);
    expect(new Set(investigations.map(item => item.id)).size).toBe(investigations.length);
    expect(new Set(allLessons.map(item => item.lesson.id)).size).toBe(allLessons.length);
    for (const item of investigations) {
      const guide = getInvestigationGuide(item.id);
      expect(guide).toBeDefined();
      for (const id of guide!.theoryIds) expect(findLesson(id), `${item.id}: ${id}`).toBeDefined();
    }
  });
  for (const item of investigations) it(`${item.id}: baseline → exploit → exact defense replay → legitimate → report → one-time treasure`, () => {
    const guide = getInvestigationGuide(item.id)!;
    const session = newWebSession();
    const db = item.roomId === 'bankcorp' ? createBankDatabase(SQL) : undefined;
    const run = (preset: RequestPreset, secure: boolean) => executeWebRequest(item.roomId, session, { method: preset.method, path: preset.path, body: JSON.parse(preset.body) }, secure, db);
    try {
      let evidence = emptyEvidence();
      const baseline = run(guide.baseline, false);
      expect(baseline.exploit).toBe(false);
      expect(baseline.status).toBeLessThan(400);
      evidence = collectEvidence(item.roomId, evidence, baseline, false);
      const attack = run(guide.attack, false);
      expect(attack.exploit).toBe(true);
      evidence = collectEvidence(item.roomId, evidence, attack, false);
      expect(investigationReady(evidence)).toBe(false);
      const blocked = run(guide.attack, true);
      expect(blocked.exploit).toBe(false);
      evidence = collectEvidence(item.roomId, evidence, blocked, true);
      expect(evidence.blocked).toBe(true);
      expect(investigationReady(evidence)).toBe(false);
      const legitimate = run(guide.legitimate, true);
      expect(legitimate.status).toBeLessThan(400);
      evidence = collectEvidence(item.roomId, evidence, legitimate, true);
      expect(investigationReady(evidence)).toBe(true);
      const answers = Object.fromEntries(item.report.map(q => [q.id, q.correct]));
      expect(reportCorrect(item.id, answers)).toBe(true);
      expect(reportCorrect(item.id, { ...answers, [item.report[0].id]: 'wrong' })).toBe(false);
      const reward = awardInvestigation(emptyWallet(), item.id);
      expect(reward.xp).toBe(item.xp);
      expect(reward.wallet.coins).toBe(item.coins);
      expect(awardInvestigation(reward.wallet, item.id).xp).toBe(0);
      const chest = openInvestigationChest(reward.wallet, item.id);
      expect(chest.coins).toBe(item.coins + item.chestCoins);
      expect(openInvestigationChest(chest, item.id)).toBe(chest);
    } finally { db?.close(); }
  });
});

describe('New target safety rules', () => {
  it('rejects role assignment without mutating the protected profile', () => {
    const session = newWebSession();
    const r = executeWebRequest('socialpulse', session, { method: 'POST', path: '/api/profile/update', body: { displayName: 'ნინო', role: 'admin' } }, true);
    expect(r.status).toBe(403);
    expect(session.profile).toBeUndefined();
  });
  it('rejects an unknown coupon without awarding credit', () => {
    const session = newWebSession();
    expect(executeWebRequest('shopmart', session, { method: 'POST', path: '/api/coupons/redeem', body: { code: 'FREE' } }, false).status).toBe(400);
    expect(session.credit).toBeUndefined();
  });
  it('rejects partner-name spoofing and unsupported external destinations', () => {
    for (const url of ['https://status.partner.test@evil.test/health', 'https://status.partner.test.evil.test/health', 'https://status.partner.test:8443/health']) {
      expect(executeWebRequest('netdiag', newWebSession(), { method: 'POST', path: '/api/fetch', body: { url } }, true).status).toBe(403);
    }
    expect(executeWebRequest('netdiag', newWebSession(), { method: 'POST', path: '/api/fetch', body: { url: 'https://external.test/' } }, false).status).toBe(404);
  });
});
