export const READING_DWELL_MS = 10_000;
export interface ProgressSummary { highest_page_read?: number; completed_at?: string | null }

export function readingPercentage(progress: ProgressSummary | null | undefined, totalPages: number): number {
  if (progress?.completed_at) return 100;
  if (totalPages <= 0) return 0;
  return Math.min(99, Math.max(0, Math.floor(((progress?.highest_page_read ?? 0) / totalPages) * 100)));
}

export function canVerifyPage(page: number, highestRead: number, elapsedMs: number, active: boolean): boolean {
  return active && page === highestRead + 1 && elapsedMs >= READING_DWELL_MS;
}
