import { cosmetics } from '@/hacklingo/data/academy';
import { getInvestigation } from '@/hacklingo/data/investigations';
import type { WebRoomId } from '@/hacklingo/data/web-rooms';
import { isDefenseProof, type LabResponse } from './webLabEngine';

export type Evidence = { own: boolean; foreignSignature: string | null; blocked: boolean; legitimate: boolean };
export const emptyEvidence = (): Evidence => ({ own: false, foreignSignature: null, blocked: false, legitimate: false });

export function collectEvidence(roomId: WebRoomId, evidence: Evidence, response: LabResponse, secure: boolean): Evidence;
export function collectEvidence(evidence: Evidence, response: LabResponse, secure: boolean): Evidence;
export function collectEvidence(roomOrEvidence: WebRoomId | Evidence, evidenceOrResponse: Evidence | LabResponse, responseOrSecure: LabResponse | boolean, maybeSecure?: boolean): Evidence {
  const legacy = typeof roomOrEvidence !== 'string';
  const roomId: WebRoomId = legacy ? 'shopmart' : roomOrEvidence;
  const evidence = (legacy ? roomOrEvidence : evidenceOrResponse) as Evidence;
  const response = (legacy ? evidenceOrResponse : responseOrSecure) as LabResponse;
  const secure = (legacy ? responseOrSecure : maybeSecure) === true;
  const successful = response.status >= 200 && response.status < 400;
  if (!secure && successful && !response.exploit) return { ...evidence, own: true };
  if (!secure && response.exploit) return { ...evidence, foreignSignature: response.signature, blocked: false, legitimate: false };
  if (secure && evidence.foreignSignature && isDefenseProof(roomId, response, new Set([evidence.foreignSignature]))) return { ...evidence, blocked: true };
  if (secure && successful && !response.exploit && response.signature !== evidence.foreignSignature) return { ...evidence, legitimate: true };
  return evidence;
}

export const investigationReady = (evidence: Evidence) => evidence.own && evidence.foreignSignature !== null && evidence.blocked && evidence.legitimate;
export function reportCorrect(caseIdOrAnswers: string | Record<string, string>, maybeAnswers?: Record<string, string>) {
  const caseId = typeof caseIdOrAnswers === 'string' ? caseIdOrAnswers : 'order-investigation';
  const answers = typeof caseIdOrAnswers === 'string' ? maybeAnswers ?? {} : caseIdOrAnswers;
  const item = getInvestigation(caseId);
  return Boolean(item && item.report.every(question => answers[question.id] === question.correct));
}

export type Wallet = { coins: number; cosmetics: string[]; equipped: string; rewards: string[] };
export const emptyWallet = (): Wallet => ({ coins: 0, cosmetics: [], equipped: '', rewards: [] });

export function awardInvestigation(wallet: Wallet, caseId = 'order-investigation'): { wallet: Wallet; xp: number } {
  const item = getInvestigation(caseId);
  if (!item || wallet.rewards.includes(item.id)) return { wallet, xp: 0 };
  return { wallet: { ...wallet, coins: wallet.coins + item.coins, rewards: [...wallet.rewards, item.id] }, xp: item.xp };
}

export function openInvestigationChest(wallet: Wallet, caseId = 'order-investigation'): Wallet {
  const item = getInvestigation(caseId);
  if (!item) return wallet;
  const key = `${item.id}:chest`;
  if (!wallet.rewards.includes(item.id) || wallet.rewards.includes(key)) return wallet;
  return { ...wallet, coins: wallet.coins + item.chestCoins, rewards: [...wallet.rewards, key] };
}

export function buyCosmetic(wallet: Wallet, id: string, items: { id: string; cost: number }[] = cosmetics): Wallet {
  const item = items.find(cosmetic => cosmetic.id === id);
  if (!item || wallet.cosmetics.includes(id) || wallet.coins < item.cost) return wallet;
  return { ...wallet, coins: wallet.coins - item.cost, cosmetics: [...wallet.cosmetics, id], equipped: id };
}
