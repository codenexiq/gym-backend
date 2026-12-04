import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeStreaks } from '../../src/modules/stats/stats.overview.service.js';

const days = (...list: string[]) => new Set(list);

describe('computeStreaks', () => {
  it('is zero without any workouts', () => {
    assert.deepEqual(computeStreaks(days(), '2026-12-04'), { current: 0, best: 0 });
  });

  it('counts consecutive days up to today', () => {
    assert.deepEqual(computeStreaks(days('2026-12-02', '2026-12-03', '2026-12-04'), '2026-12-04'), {
      current: 3,
      best: 3,
    });
  });

  it('keeps the streak alive when the last workout was yesterday', () => {
    assert.equal(computeStreaks(days('2026-12-02', '2026-12-03'), '2026-12-04').current, 2);
  });

  it('breaks the streak after a missed day but remembers the best run', () => {
    const result = computeStreaks(
      days('2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-12-01'),
      '2026-12-04',
    );
    assert.deepEqual(result, { current: 0, best: 4 });
  });

  it('counts runs across a month end', () => {
    assert.equal(computeStreaks(days('2026-11-29', '2026-11-30', '2026-12-01'), '2026-12-01').current, 3);
  });
});
