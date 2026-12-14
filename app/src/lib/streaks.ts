// Keep in sync with backend/app/scheduling.py
import { addDays, weekdayIndex } from './dates';

export type Schedule = 'daily' | 'custom';

export function isScheduled(schedule: Schedule, weekdays: number[], iso: string): boolean {
  if (schedule === 'daily') return true;
  return weekdays.includes(weekdayIndex(iso));
}

export function currentStreak(
  schedule: Schedule,
  weekdays: number[],
  completed: Set<string>,
  today: string,
  createdOn: string,
): number {
  if (today < createdOn) return 0;
  let cursor = today;
  if (!isScheduled(schedule, weekdays, today) || !completed.has(today)) {
    cursor = addDays(today, -1);
  }
  let streak = 0;
  for (let guard = 0; guard < 500; guard += 1) {
    if (cursor < createdOn) break;
    if (!isScheduled(schedule, weekdays, cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (completed.has(cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
      continue;
    }
    break;
  }
  return streak;
}

export function longestStreak(
  schedule: Schedule,
  weekdays: number[],
  completed: Set<string>,
  today: string,
  createdOn: string,
): number {
  if (today < createdOn) return 0;
  let longest = 0;
  let current = 0;
  let cursor = createdOn;
  while (cursor <= today) {
    if (isScheduled(schedule, weekdays, cursor)) {
      if (completed.has(cursor)) {
        current += 1;
        if (current > longest) longest = current;
      } else {
        current = 0;
      }
    }
    cursor = addDays(cursor, 1);
  }
  return longest;
}

export function completionRate(
  schedule: Schedule,
  weekdays: number[],
  completed: Set<string>,
  today: string,
  createdOn: string,
  window = 30,
): number {
  const start = addDays(today, -(window - 1));
  let cursor = start < createdOn ? createdOn : start;
  let scheduled = 0;
  let done = 0;
  while (cursor <= today) {
    if (isScheduled(schedule, weekdays, cursor)) {
      scheduled += 1;
      if (completed.has(cursor)) done += 1;
    }
    cursor = addDays(cursor, 1);
  }
  if (scheduled === 0) return 0;
  return done / scheduled;
}

export function scheduleLabel(schedule: Schedule, weekdays: number[]): string {
  if (schedule === 'daily') return 'Every day';
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return weekdays.map((day) => names[day] ?? '').filter(Boolean).join(' · ');
}
