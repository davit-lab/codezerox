import { useSyncExternalStore } from 'react';
import { investigations } from '@/hacklingo/data/investigations';
import { allLessons } from '@/hacklingo/data/theory';
import { webRooms } from '@/hacklingo/data/web-rooms';
import { labs } from '@/hacklingo/data/labs';
import { exerciseCats } from '@/hacklingo/data/exercises';
import { glossary } from '@/hacklingo/data/glossary';

/** Free plan: only the first two items of every section are open. */
export const FREE_PER_SECTION = 2;
export const FREE_TERMS = 20;
export const DEFAULT_PRO_PRICE_GEL = 30;
export type Section = 'cases' | 'theory' | 'web' | 'labs' | 'exercises' | 'terms';

const order: Record<Section, string[]> = {
  cases: investigations.map(item => item.id),
  theory: allLessons.map(item => item.lesson.id),
  web: webRooms.map(item => item.id),
  labs: labs.map(item => item.id),
  exercises: [...exerciseCats.map(item => item.id), 'mix'],
  terms: [...glossary].sort((a, b) => a.term.localeCompare(b.term)).map(item => item.term),
};
export const sectionSize = (section: Section) => order[section].length;
export function isFree(section: Section, id: string) {
  const index = order[section].indexOf(id);
  return index >= 0 && index < (section === 'terms' ? FREE_TERMS : FREE_PER_SECTION);
}
/** Unknown ids are left to the page's own not-found state. */
export const isKnown = (section: Section, id: string) => order[section].includes(id);
export function canOpen(section: Section, id: string, pro: boolean) { return pro || isFree(section, id); }
/** Active only while the paid period has not ended. */
export function isActiveSubscription(row: { status?: string | null; expires_at?: string | null } | null | undefined, now = Date.now()) {
  return !!row && row.status === 'active' && !!row.expires_at && Date.parse(row.expires_at) > now;
}

type AccessState = { pro: boolean; expiresAt: string | null; signedIn: boolean };
let state: AccessState = { pro: false, expiresAt: null, signedIn: false };
const listeners = new Set<() => void>();
export function configureAccess(next: AccessState) { state = next; listeners.forEach(listener => listener()); }
const subscribe = (callback: () => void) => { listeners.add(callback); return () => { listeners.delete(callback); }; };
export function useAccess() {
  const current = useSyncExternalStore(subscribe, () => state, () => state);
  return { ...current, canOpen: (section: Section, id: string) => canOpen(section, id, current.pro) };
}
