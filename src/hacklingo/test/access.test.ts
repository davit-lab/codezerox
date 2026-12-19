import { describe, expect, it } from 'vitest';
import { canOpen, isActiveSubscription, FREE_PER_SECTION } from '../lib/access';
import { investigations } from '../data/investigations';
import { allLessons } from '../data/theory';
import { webRooms } from '../data/web-rooms';
import { labs } from '../data/labs';
import { exerciseCats } from '../data/exercises';

describe('Hacklingo free plan', () => {
  const sections = [
    ['cases', investigations.map(x => x.id)], ['theory', allLessons.map(x => x.lesson.id)], ['web', webRooms.map(x => x.id)],
    ['labs', labs.map(x => x.id)], ['exercises', exerciseCats.map(x => x.id)],
  ] as const;
  it('opens exactly two examples per section without Pro', () => {
    expect(FREE_PER_SECTION).toBe(2);
    for (const [section, ids] of sections) expect(ids.filter(id => canOpen(section, id, false))).toEqual(ids.slice(0, 2));
  });
  it('keeps the mixed challenge and unknown items locked without Pro', () => {
    expect(canOpen('exercises', 'mix', false)).toBe(false);
    expect(canOpen('theory', 'no-such-lesson', false)).toBe(false);
  });
  it('opens everything with Pro', () => {
    for (const [section, ids] of sections) expect(ids.every(id => canOpen(section, id, true))).toBe(true);
    expect(canOpen('exercises', 'mix', true)).toBe(true);
  });
  it('treats only an active, unexpired subscription as Pro', () => {
    const now = Date.parse('2027-01-10T00:00:00Z');
    expect(isActiveSubscription({ status: 'active', expires_at: '2027-01-20T00:00:00Z' }, now)).toBe(true);
    expect(isActiveSubscription({ status: 'active', expires_at: '2027-01-09T00:00:00Z' }, now)).toBe(false);
    expect(isActiveSubscription({ status: 'cancelled', expires_at: '2027-01-20T00:00:00Z' }, now)).toBe(false);
    expect(isActiveSubscription(null, now)).toBe(false);
  });
});
