import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatFileSize, formatModifiedDate } from './format';

describe('formatModifiedDate', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders an earlier-today timestamp as HH:mm (24-hour)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 2, 20, 0, 0));
    const earlierToday = new Date(2026, 7, 2, 9, 5, 0).getTime();
    expect(formatModifiedDate(earlierToday)).toBe('09:05');
  });

  it('renders an afternoon today timestamp in 24-hour form, not 12-hour', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 2, 22, 0, 0));
    const afternoonToday = new Date(2026, 7, 2, 14, 5, 0).getTime();
    // A 12-hour/hour12 regression would render "02:05 PM" instead of "14:05".
    expect(formatModifiedDate(afternoonToday)).toBe('14:05');
  });

  it('renders 23:59 the previous day as a date when now is 00:00:01 the next day, despite being under an hour ago', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 2, 0, 0, 1));
    const lateNightPreviousDay = new Date(2026, 7, 1, 23, 59, 0).getTime();
    expect(formatModifiedDate(lateNightPreviousDay)).toBe('Aug 1, 2026');
  });

  it('includes the year for a timestamp from a previous year', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 2, 12, 0, 0));
    const previousYear = new Date(2025, 0, 5, 10, 0, 0).getTime();
    expect(formatModifiedDate(previousYear)).toBe('Jan 5, 2025');
    expect(formatModifiedDate(previousYear)).toMatch(/2025/);
  });
});

describe('formatFileSize', () => {
  it('formats zero bytes as "0 B"', () => {
    expect(formatFileSize(0)).toBe('0 B');
  });

  it('formats a negative size as "0 B"', () => {
    expect(formatFileSize(-100)).toBe('0 B');
  });

  it('formats a plain byte value below 1024 with no decimal', () => {
    expect(formatFileSize(500)).toBe('500 B');
  });

  it('formats exactly 1024 bytes as the KB boundary with one decimal', () => {
    expect(formatFileSize(1024)).toBe('1.0 KB');
  });

  it('formats a mid-range KB value with a fractional result', () => {
    expect(formatFileSize(1536)).toBe('1.5 KB');
  });

  it('formats exactly 1024 * 1024 bytes as the MB boundary with one decimal', () => {
    expect(formatFileSize(1024 * 1024)).toBe('1.0 MB');
  });

  it('formats a mid-range MB value with a fractional result', () => {
    expect(formatFileSize(1.5 * 1024 * 1024)).toBe('1.5 MB');
  });
});
