import { describe, expect, it } from 'vitest';
import { canVerifyPage, readingPercentage } from '@/lib/reader/progress';
import { draftKey, inferReaderLanguage } from '@/lib/reader/codeTemplates';
describe('reading completion', () => {
 it('jumping to the final page does not count skipped pages', () => { expect(canVerifyPage(300, 20, 60_000, true)).toBe(false); expect(readingPercentage({ highest_page_read: 20 }, 300)).toBe(6); });
 it('requires ten seconds on the next sequential page', () => { expect(canVerifyPage(21, 20, 9999, true)).toBe(false); expect(canVerifyPage(21, 20, 10_000, true)).toBe(true); });
 it('does not count reading while the tab or reader is inactive', () => expect(canVerifyPage(21, 20, 10_000, false)).toBe(false));
 it('caps fully read pages at 99 until explicitly finished', () => expect(readingPercentage({ highest_page_read: 300 }, 300)).toBe(99));
 it('counts explicit completion as 100', () => expect(readingPercentage({ highest_page_read: 20, completed_at: '2026-12-10T06:11:00Z' }, 300)).toBe(100));
 it('does not infer historical progress from a saved position', () => expect(readingPercentage({}, 300)).toBe(0));
});
describe('reader code drafts', () => {
 it('separates users and books', () => { expect(draftKey('a','book')).not.toBe(draftKey('b','book')); expect(draftKey('a','book')).not.toBe(draftKey('a','other')); });
 it('selects C++ and web templates by book subject', () => { expect(inferReaderLanguage('C++')).toBe('cpp'); expect(inferReaderLanguage('html')).toBe('web'); expect(inferReaderLanguage('JavaScript')).toBe('javascript'); });
});
