import { describe, expect, it } from 'vitest';
import { awardInvestigation, buyCosmetic, collectEvidence, emptyEvidence, emptyWallet, investigationReady, openInvestigationChest, reportCorrect } from '@/hacklingo/lib/academyEngine';
import { executeWebRequest, newWebSession } from '@/hacklingo/lib/webLabEngine';
const request = (id: number, secure = false) => executeWebRequest('shopmart', newWebSession(), { method: 'GET', path: `/api/orders/${id}`, body: {} }, secure);
describe('Investigation evidence', () => {
  it('requires a baseline, foreign read, matching blocked replay and legitimate access', () => {
    let e = emptyEvidence();
    e = collectEvidence(e, request(1042), false);
    expect(e.own).toBe(true);
    e = collectEvidence(e, request(1043), false);
    expect(investigationReady(e)).toBe(false);
    e = collectEvidence(e, request(1043, true), true);
    expect(e.blocked).toBe(true);
    expect(investigationReady(e)).toBe(false);
    e = collectEvidence(e, request(1042, true), true);
    expect(investigationReady(e)).toBe(true);
  });
  it('does not credit a blocked request before a successful attack', () => {
    expect(collectEvidence(emptyEvidence(), request(1043, true), true).blocked).toBe(false);
  });
  it('does not credit a different blocked signature', () => {
    const e = collectEvidence(emptyEvidence(), request(1043), false);
    expect(collectEvidence(e, { ...request(1043, true), signature: 'different-request' }, true).blocked).toBe(false);
  });
  it('requires all three correct report answers', () => {
    expect(reportCorrect({ cause: 'owner', impact: 'read', fix: 'check' })).toBe(true);
    expect(reportCorrect({ cause: 'owner', impact: 'delete', fix: 'check' })).toBe(false);
    expect(reportCorrect({ cause: 'owner', impact: 'read' })).toBe(false);
  });
});
describe('Cosmetic rewards', () => {
  it('awards 80 XP and 20 coins once per investigation', () => {
    const first = awardInvestigation(emptyWallet());
    expect(first.xp).toBe(80); expect(first.wallet.coins).toBe(20);
    const repeat = awardInvestigation(first.wallet);
    expect(repeat.xp).toBe(0); expect(repeat.wallet.coins).toBe(20);
  });
  it('locks the chest until the investigation is complete', () => {
    expect(openInvestigationChest(emptyWallet()).coins).toBe(0);
  });
  it('awards 40 chest coins only once', () => {
    const wallet = awardInvestigation(emptyWallet()).wallet;
    const opened = openInvestigationChest(wallet);
    expect(opened.coins).toBe(60); expect(openInvestigationChest(opened).coins).toBe(60);
  });
  it('rejects purchases without sufficient coins or for unknown items', () => {
    const wallet = emptyWallet();
    expect(buyCosmetic(wallet, 'observer')).toBe(wallet);
    expect(buyCosmetic({ ...wallet, coins: 100 }, 'unknown').cosmetics).toEqual([]);
  });
  it('charges 30 coins for the observer title once and equips it', () => {
    const wallet = openInvestigationChest(awardInvestigation(emptyWallet()).wallet);
    const bought = buyCosmetic(wallet, 'observer');
    expect(bought.coins).toBe(30); expect(bought.equipped).toBe('observer');
    expect(buyCosmetic(bought, 'observer')).toBe(bought);
  });
  it('charges 60 coins for the guardian title', () => {
    const wallet = openInvestigationChest(awardInvestigation(emptyWallet()).wallet);
    expect(buyCosmetic(wallet, 'guardian').coins).toBe(0);
  });
});
