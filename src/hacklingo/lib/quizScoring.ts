export function comboMultiplier(streak: number): number {
  if (streak >= 8) return 5;
  if (streak >= 5) return 3;
  if (streak >= 3) return 2;
  return 1;
}
export function scoreAnswer(correct: boolean, previousStreak: number) {
  const streak = correct ? previousStreak + 1 : 0;
  return { streak, xp: correct ? 5 * comboMultiplier(streak) : 0 };
}
export function perfectBonus(correct: number, total: number, hearts: number): number {
  return total > 0 && correct === total && hearts === 3 ? 20 : 0;
}
