import { describe, expect, it } from 'vitest';
import { investigationCoach, statusMeaning } from '@/hacklingo/lib/coach';
import { emptyEvidence } from '@/hacklingo/lib/academyEngine';

const labels = { baseline: 'ჩვეულებრივი', attack: 'შეტევა', legitimate: 'კანონიერი', secure: 'დაცვა', send: 'გაგზავნა' };
describe('step-by-step guidance in an investigation', () => {
  it('ticks the normal request first and the attack second', () => {
    expect(investigationCoach(2, emptyEvidence(), false, labels).map(x => x.done)).toEqual([false, false, false]);
    expect(investigationCoach(2, { ...emptyEvidence(), own: true }, false, labels).map(x => x.done)).toEqual([true, false, false]);
    expect(investigationCoach(2, { ...emptyEvidence(), own: true, foreignSignature: 'x' }, false, labels).map(x => x.done)).toEqual([true, true, true]);
  });
  it('asks for protection, the refused attack and a working normal request, in that order', () => {
    const attacked = { ...emptyEvidence(), own: true, foreignSignature: 'x' };
    expect(investigationCoach(3, attacked, false, labels).map(x => x.done)).toEqual([false, false, false]);
    expect(investigationCoach(3, attacked, true, labels).map(x => x.done)).toEqual([true, false, false]);
    expect(investigationCoach(3, { ...attacked, blocked: true, legitimate: true }, true, labels).map(x => x.done)).toEqual([true, true, true]);
  });
  it('explains refusals differently from "not recognised"', () => {
    expect(statusMeaning(403)).toContain('უფლება');
    expect(statusMeaning(401)).toContain('ვერ გიცნო');
    expect(statusMeaning(200)).toContain('გამოვიდა');
  });
});
