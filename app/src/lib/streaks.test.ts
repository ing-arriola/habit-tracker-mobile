import assert from 'node:assert/strict';
import test from 'node:test';

import { completionRate, currentStreak, longestStreak } from './streaks';

test('daily streak waits until today is missed', () => {
  const completed = new Set(['2026-06-01', '2026-06-02', '2026-06-03']);
  assert.equal(currentStreak('daily', [], completed, '2026-06-04', '2026-06-01'), 3);
  assert.equal(longestStreak('daily', [], completed, '2026-06-04', '2026-06-01'), 3);
  completed.add('2026-06-04');
  assert.equal(currentStreak('daily', [], completed, '2026-06-04', '2026-06-01'), 4);
});

test('a gap resets the current streak', () => {
  const completed = new Set(['2026-06-01', '2026-06-02', '2026-06-04']);
  assert.equal(currentStreak('daily', [], completed, '2026-06-04', '2026-06-01'), 1);
  assert.equal(longestStreak('daily', [], completed, '2026-06-04', '2026-06-01'), 2);
});

test('weekends do not break a weekday habit', () => {
  const completed = new Set(['2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04', '2026-06-05']);
  const weekdays = [0, 1, 2, 3, 4];
  assert.equal(currentStreak('custom', weekdays, completed, '2026-06-07', '2026-06-01'), 5);
  assert.equal(longestStreak('custom', weekdays, completed, '2026-06-07', '2026-06-01'), 5);
});

test('completion rate ignores days before the habit existed', () => {
  const rate = completionRate('daily', [], new Set(['2026-06-03']), '2026-06-04', '2026-06-03', 30);
  assert.equal(rate, 0.5);
});
