import { describe, expect, it } from 'vitest';
import { comboMultiplier, scoreAnswer, perfectBonus } from '@/hacklingo/lib/quizScoring';
describe('combo rewards', () => {
  it('awards x2 on the third consecutive correct answer', () => { expect(scoreAnswer(true, 2)).toEqual({ streak: 3, xp: 10 }); });
  it('awards x3 on the fifth consecutive correct answer', () => { expect(scoreAnswer(true, 4)).toEqual({ streak: 5, xp: 15 }); });
  it('awards x5 on the eighth consecutive correct answer', () => { expect(scoreAnswer(true, 7)).toEqual({ streak: 8, xp: 25 }); });
  it('resets the combo and awards no XP on an incorrect answer', () => { expect(scoreAnswer(false, 8)).toEqual({ streak: 0, xp: 0 }); expect(comboMultiplier(0)).toBe(1); });
  it('awards the existing 20 XP perfect completion bonus only with all answers and hearts', () => { expect(perfectBonus(10, 10, 3)).toBe(20); expect(perfectBonus(9, 10, 3)).toBe(0); expect(perfectBonus(10, 10, 2)).toBe(0); });
});
