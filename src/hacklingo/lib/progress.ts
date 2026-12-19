import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cosmetics } from '@/hacklingo/data/academy';
import { getInvestigation } from '@/hacklingo/data/investigations';
import { awardInvestigation, buyCosmetic, emptyWallet, investigationReady, openInvestigationChest, reportCorrect, type Evidence, type Wallet } from './academyEngine';

export interface Progress {
  xp: number;
  lessons: string[];
  tasks: string[];
  quiz: Record<string, number>;
  lastDay: string;
  streak: number;
  wallet: Wallet;
}

const EMPTY: Progress = { xp: 0, lessons: [], tasks: [], quiz: {}, lastDay: "", streak: 0, wallet: emptyWallet() };
let cache: Progress = EMPTY;
let owner: string | null = null;
let sessionVersion = 0;
let writes = Promise.resolve();
const listeners = new Set<() => void>();

function today() { return new Date().toISOString().slice(0, 10); }
function load() { /* ProgressGate hydrates Cloud state before rendering activities. */ }
export function configureProgress(userId: string | null, saved: unknown) {
  sessionVersion += 1;
  owner = userId;
  const data = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Partial<Progress>;
  cache = { ...EMPTY, ...data, wallet: { ...emptyWallet(), ...data.wallet } };
  listeners.forEach(listener => listener());
}
function commit(next: Progress) {
  cache = next;
  const userId = owner;
  const version = sessionVersion;
  if (userId) {
    writes = writes.then(async () => {
      if (version !== sessionVersion || userId !== owner) return;
      const { error } = await supabase.from('hacklingo_progress').upsert({
        user_id: userId, progress: JSON.parse(JSON.stringify(next)), updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });
      if (error) toast.error('პროგრესი ვერ შეინახა. ინტერნეტი გადაამოწმე და ხელახლა სცადე.', {
        action: { label: 'ხელახლა შენახვა', onClick: () => { if (owner === userId && version === sessionVersion) commit(cache); } },
      });
    }).catch(() => { toast.error('პროგრესი ვერ შეინახა. კავშირი გადაამოწმე.'); });
  }
  listeners.forEach(listener => listener());
}
function touchStreak(progress: Progress): Progress {
  const current = today();
  if (progress.lastDay === current) return progress;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  return { ...progress, lastDay: current, streak: progress.lastDay === yesterday ? progress.streak + 1 : 1 };
}
export function addXp(amount: number) { load(); commit(touchStreak({ ...cache, xp: cache.xp + amount })); }
export function completeLesson(id: string, xp: number) {
  load();
  if (cache.lessons.includes(id)) return false;
  commit(touchStreak({ ...cache, lessons: [...cache.lessons, id], xp: cache.xp + xp }));
  return true;
}
export function solveTask(labId: string, taskId: string, xp: number) {
  load();
  const key = `${labId}:${taskId}`;
  if (cache.tasks.includes(key)) return false;
  commit(touchStreak({ ...cache, tasks: [...cache.tasks, key], xp: cache.xp + xp }));
  return true;
}
export function saveQuiz(category: string, percentage: number, xp: number) {
  load();
  const best = Math.max(cache.quiz[category] ?? 0, percentage);
  commit(touchStreak({ ...cache, quiz: { ...cache.quiz, [category]: best }, xp: cache.xp + xp }));
}
export function resetProgress() { load(); commit(EMPTY); }
export function finishInvestigation(caseId: string, evidence: Evidence, answers: Record<string, string>) {
  load();
  if (!getInvestigation(caseId) || !investigationReady(evidence) || !reportCorrect(caseId, answers)) return false;
  const result = awardInvestigation(cache.wallet, caseId);
  if (result.xp === 0) return false;
  commit(touchStreak({ ...cache, wallet: result.wallet, xp: cache.xp + result.xp }));
  return true;
}
export function claimChest(caseId: string) {
  load();
  const wallet = openInvestigationChest(cache.wallet, caseId);
  if (wallet === cache.wallet) return false;
  commit({ ...cache, wallet });
  return true;
}
export function purchaseCosmetic(id: string) {
  load();
  const wallet = buyCosmetic(cache.wallet, id, cosmetics);
  if (wallet === cache.wallet) return false;
  commit({ ...cache, wallet });
  return true;
}
export function equipCosmetic(id: string) {
  load();
  if (!cache.wallet.cosmetics.includes(id)) return;
  commit({ ...cache, wallet: { ...cache.wallet, equipped: id } });
}
function subscribe(callback: () => void) {
  load();
  listeners.add(callback);
  callback();
  return () => { listeners.delete(callback); };
}
export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, () => { load(); return cache; }, () => EMPTY);
}
export const levelOf = (xp: number) => Math.floor(xp / 150) + 1;
export const levelProgress = (xp: number) => (xp % 150) / 150;
export const LEVEL_NAMES = ["ახალბედა", "სკრიპტ-კიდი", "ექსპლორერი", "ჰანტერი", "პენტესტერი", "ელიტა", "ლეგენდა"];
export const levelName = (xp: number) => LEVEL_NAMES[Math.min(levelOf(xp) - 1, LEVEL_NAMES.length - 1)];
