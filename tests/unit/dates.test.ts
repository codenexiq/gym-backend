import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addDays, diffDays, endOfMonth, localDayStartUtc, startOfWeek, toLocalDay } from '../../src/lib/dates/index.js';

describe('dates', () => {
  it('adds days across month and year ends', () => {
    assert.equal(addDays('2026-01-31', 1), '2026-02-01');
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  });

  it('counts days between two dates', () => {
    assert.equal(diffDays('2026-12-01', '2026-12-04'), 3);
    assert.equal(diffDays('2026-12-04', '2026-12-01'), -3);
  });

  it('finds the Monday of a week', () => {
    assert.equal(startOfWeek('2026-12-04'), '2026-11-30'); // Friday -> Monday
    assert.equal(startOfWeek('2026-12-06'), '2026-11-30'); // Sunday belongs to the same week
    assert.equal(startOfWeek('2026-11-30'), '2026-11-30');
  });

  it('knows the last day of a month, leap years included', () => {
    assert.equal(endOfMonth('2028-02-10'), '2028-02-29');
    assert.equal(endOfMonth('2026-02-10'), '2026-02-28');
    assert.equal(endOfMonth('2026-12-04'), '2026-12-31');
  });

  it('converts between UTC moments and the member’s local day', () => {
    // 23:30 UTC is already the next day in UTC+5 (tzOffset -300).
    assert.equal(toLocalDay(new Date('2026-12-04T23:30:00Z'), -300), '2026-12-05');
    assert.equal(toLocalDay(new Date('2026-12-04T23:30:00Z'), 0), '2026-12-04');
    assert.equal(localDayStartUtc('2026-12-05', -300).toISOString(), '2026-12-04T19:00:00.000Z');
  });
});
