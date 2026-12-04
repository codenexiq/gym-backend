// Throwaway check of the live-workout state machine (frontend/src/features/workouts/session).
// Run:  npx tsx scripts/session-reducer-check.ts
import {
  initialSessionState,
  parseReps,
  sessionDurationSeconds,
  sessionReducer,
  type SessionAction,
  type SessionState,
  type SessionStep,
} from '../../frontend/src/features/workouts/session/session.reducer.ts';

let failures = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  -> ${detail}`}`);
};
const run = (state: SessionState, ...actions: SessionAction[]) => actions.reduce(sessionReducer, state);

const step = (exerciseId: number, setNumber: number, totalSets: number, rest = 3): SessionStep => ({
  exerciseId, exerciseName: `Move ${exerciseId}`, imageUrl: null, setNumber, totalSets, reps: 10, weightKg: 20, restSeconds: rest,
});
// Exercise 1 has 2 sets, exercise 2 has 1 set.
const steps = [step(1, 1, 2), step(1, 2, 2), step(2, 1, 1)];
const T0 = 1_000_000;
const started = run(initialSessionState, { type: 'start', workoutId: 'w', workoutName: 'Test', steps, at: T0 });

check('start enters the work phase on set 1', started.phase === 'work' && started.index === 0 && started.done.length === 0);
check('start with no steps stays idle', run(initialSessionState, { type: 'start', workoutId: 'w', workoutName: 't', steps: [], at: T0 }).phase === 'idle');

// work -> rest -> next set
const s1 = run(started, { type: 'tick' }, { type: 'tick' });
check('tick counts time on the current set', s1.elapsedInSet === 2);
const rest = run(s1, { type: 'finishSet', at: T0 + 5000 });
check('finishing a set starts the rest with its rest time', rest.phase === 'rest' && rest.restRemaining === 3 && rest.restTotal === 3 && rest.index === 0, JSON.stringify({ p: rest.phase, r: rest.restRemaining }));
check('finished set is recorded', rest.done.length === 1 && rest.done[0]?.stepIndex === 0 && rest.done[0]?.reps === 10 && rest.done[0]?.weightKg === 20);
const rest2 = run(rest, { type: 'tick' });
check('tick counts the rest down', rest2.restRemaining === 2 && rest2.phase === 'rest');
const next = run(rest2, { type: 'tick' }, { type: 'tick' });
check('rest reaching zero starts the next set', next.phase === 'work' && next.index === 1 && next.elapsedInSet === 0 && next.restRemaining === 0, JSON.stringify({ p: next.phase, i: next.index }));
check('skipRest starts the next set immediately', run(rest, { type: 'skipRest' }).index === 1 && run(rest, { type: 'skipRest' }).phase === 'work');
check('skipRest during work does nothing', run(started, { type: 'skipRest' }) === started);

// adjust rest
const plus = run(rest, { type: 'adjustRest', delta: 15 });
check('+15s adds to the remaining and grows the total', plus.restRemaining === 18 && plus.restTotal === 18);
const minus = run(plus, { type: 'adjustRest', delta: -15 });
check('-15s subtracts again', minus.restRemaining === 3 && minus.restTotal === 18);
const zero = run(rest, { type: 'adjustRest', delta: -15 });
check('taking away more than remains ends the rest', zero.phase === 'work' && zero.index === 1);

// previous
const backFromRest = run(rest, { type: 'previous' });
check('previous during rest returns to the set just done and un-records it', backFromRest.phase === 'work' && backFromRest.index === 0 && backFromRest.done.length === 0);
const secondSet = run(started, { type: 'finishSet', at: T0 + 1000 }, { type: 'skipRest' });
const backFromWork = run(secondSet, { type: 'previous' });
check('previous during work goes back one set and drops its record', backFromWork.index === 0 && backFromWork.done.length === 0, JSON.stringify({ i: backFromWork.index, d: backFromWork.done.length }));
check('previous on the very first set does nothing', run(started, { type: 'previous' }) === started);

// whole workout
let all = started;
const finishTimes = [T0 + 60_000, T0 + 120_000, T0 + 180_000];
for (let i = 0; i < steps.length; i += 1) {
  all = run(all, { type: 'finishSet', at: finishTimes[i] as number });
  if (all.phase === 'rest') all = run(all, { type: 'skipRest' });
}
check('finishing the last set ends the workout', all.phase === 'finished' && all.endedAt === T0 + 180_000 && all.done.length === 3, JSON.stringify({ p: all.phase, d: all.done.length }));
check('duration is end minus start', sessionDurationSeconds(all) === 180, String(sessionDurationSeconds(all)));
check('finishSet after the end changes nothing', run(all, { type: 'finishSet', at: T0 + 999_999 }) === all);

// pause accounting
const paused = run(started, { type: 'togglePause', at: T0 + 10_000 });
check('pause sets the paused flag', paused.paused && paused.pausedAt === T0 + 10_000);
check('tick does nothing while paused', run(paused, { type: 'tick' }) === paused);
const resumed = run(paused, { type: 'togglePause', at: T0 + 40_000 });
check('resume adds the paused time up', !resumed.paused && resumed.pausedMs === 30_000 && resumed.pausedAt === null);
const pausedFinish = run(started, { type: 'togglePause', at: T0 + 10_000 }, { type: 'togglePause', at: T0 + 40_000 });
let withPause = pausedFinish;
for (const at of [T0 + 100_000, T0 + 110_000, T0 + 120_000]) {
  withPause = run(withPause, { type: 'finishSet', at });
  if (withPause.phase === 'rest') withPause = run(withPause, { type: 'skipRest' });
}
check('paused time is not counted in the duration', sessionDurationSeconds(withPause) === 90, String(sessionDurationSeconds(withPause)));
const finishWhilePaused = run(started, { type: 'togglePause', at: T0 + 5_000 }, { type: 'finishSet', at: T0 + 25_000 });
check('finishing a set while paused resumes and counts the pause', !finishWhilePaused.paused && finishWhilePaused.pausedMs === 20_000, JSON.stringify({ p: finishWhilePaused.paused, ms: finishWhilePaused.pausedMs }));

// finish early
const early = run(started, { type: 'finishSet', at: T0 + 1000 }, { type: 'finishEarly', at: T0 + 30_000 });
check('finishing early keeps the sets already done', early.phase === 'finished' && early.done.length === 1 && early.endedAt === T0 + 30_000);
check('finishing early while idle does nothing', run(initialSessionState, { type: 'finishEarly', at: T0 }) === initialSessionState);
check('reset returns to idle', run(early, { type: 'reset' }) === initialSessionState);

// no rest time
const noRest = run(
  run(initialSessionState, { type: 'start', workoutId: 'w', workoutName: 't', steps: [step(1, 1, 2, 0), step(1, 2, 2, 0)], at: T0 }),
  { type: 'finishSet', at: T0 + 1000 },
);
check('a set with 0s rest goes straight to the next set', noRest.phase === 'work' && noRest.index === 1);

// parseReps
check('parseReps "10" -> 10', parseReps('10') === 10);
check('parseReps "8-10" -> 10', parseReps('8-10') === 10);
check('parseReps null -> 10', parseReps(null) === 10);
check('parseReps "AMRAP" -> 10', parseReps('AMRAP') === 10);
check('parseReps "0" -> 10', parseReps('0') === 10);

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) FAILED.`);
process.exitCode = failures === 0 ? 0 : 1;
