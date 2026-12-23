import { expect, test } from '@playwright/test';
import { formatDate, formatSize } from '../src/lib/format';

test('sizes are readable', () => {
  const sizes = [0, 1023, 1536, 150 * 1024, 5 * 1024 ** 3, 3000 * 1024 ** 4].map(formatSize);
  expect(sizes).toEqual(['0 B', '1023 B', '1.5 KB', '150 KB', '5.0 GB', '3000 TB']);
});

test('dates are readable', () => {
  const at = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString();
  };
  expect(formatDate(at(0))).toMatch(/^Today, \d\d:\d\d$/);
  expect(formatDate(at(1))).toBe('Yesterday');
  expect(formatDate('2001-12-03T12:00:00Z')).toBe('3 Dec 2001');
});
