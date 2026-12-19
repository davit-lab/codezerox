import { describe, expect, it } from 'vitest';
import { paymentTarget } from '@/hacklingo/lib/payment';

describe('where the Pro payment page opens', () => {
  it('uses the site page when Hacklingo sits directly in it', () => {
    const page = {};
    expect(paymentTarget({ parent: page, top: page })).toBe('page');
  });
  it('uses a new tab when the site itself is framed, as in the preview', () => {
    expect(paymentTarget({ parent: {}, top: {} })).toBe('tab');
  });
});
