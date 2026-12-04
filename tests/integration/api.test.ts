/*
 * End-to-end checks against a real MySQL database: the app is started on a free port and
 * called over HTTP like the mobile app does. Runs only with INTEGRATION=1 (CI sets it, with a
 * throwaway database), so it never touches a developer's own data by accident.
 */
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';

const enabled = process.env.INTEGRATION === '1';

describe('API (integration)', { skip: !enabled && 'set INTEGRATION=1 with a test database' }, () => {
  let base = '';
  let close: () => Promise<void> = async () => {};
  let token = '';
  const email = `ci-${Date.now()}@example.com`;
  const extraEmails: string[] = [];

  const call = async (path: string, init: { method?: string; body?: unknown; auth?: boolean } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(init.auth === false || !token ? {} : { Authorization: `Bearer ${token}` }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };

  before(async () => {
    const { runMigrations } = await import('../../src/db/migrate.js');
    const { seedCatalog } = await import('../../src/db/seeds/catalog.js');
    const { app } = await import('../../src/app/index.js');
    const { pool } = await import('../../src/db/client/index.js');
    await runMigrations();
    await seedCatalog();
    const server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', () => resolve()));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    close = async () => {
      // Remove the test account; its profile, logs and photos rows go with it (ON DELETE CASCADE).
      const { db } = await import('../../src/db/client/index.js');
      const { users } = await import('../../src/db/schema/index.js');
      const { inArray } = await import('drizzle-orm');
      await db.delete(users).where(inArray(users.email, [email, ...extraEmails]));
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await pool.end();
    };
  });

  after(() => close());

  it('reports a healthy database', async () => {
    const res = await call('/health', { auth: false });
    assert.equal(res.status, 200);
    assert.equal(res.body.database, 'up');
  });

  it('rejects protected routes without a token', async () => {
    const res = await call('/api/v1/workouts', { auth: false });
    assert.equal(res.status, 401);
  });

  it('signs up and logs in', async () => {
    const reg = await call('/api/v1/auth/register', {
      method: 'POST',
      auth: false,
      body: { fullName: 'CI Tester', email, password: 'Str0ngPass!' },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.accessToken);

    const login = await call('/api/v1/auth/login', { method: 'POST', auth: false, body: { email, password: 'Str0ngPass!' } });
    assert.equal(login.status, 200);
    token = login.body.accessToken;

    const wrong = await call('/api/v1/auth/login', { method: 'POST', auth: false, body: { email, password: 'nope-nope' } });
    assert.equal(wrong.status, 401);
  });

  /** The 4-digit code in the newest email to `to` (taken from its subject line). */
  const lastCode = async (to: string) => {
    const { testOutbox } = await import('../../src/lib/mailer/index.js');
    // Reset emails are sent in the background; give them a moment.
    await new Promise((resolve) => setTimeout(resolve, 50));
    const mail = testOutbox.findLast((m) => m.to === to);
    assert.ok(mail, `an email was sent to ${to}`);
    const code = mail.subject.match(/^(\d{4}) /)?.[1];
    assert.ok(code && mail.text.includes(code) && mail.html.includes(code));
    return code;
  };
  const otherThan = (code: string) => (code === '0000' ? '1111' : '0000');

  it('emails a verification code that verifies the account', async () => {
    const sent = await call('/api/v1/auth/email/send-code', { method: 'POST' });
    assert.equal(sent.status, 200);
    assert.equal(sent.body.devCode, undefined, 'the code is never returned when it is emailed');
    const code = await lastCode(email);

    const again = await call('/api/v1/auth/email/send-code', { method: 'POST' });
    assert.equal(again.status, 429, 'a new code needs a short wait');
    assert.equal(again.body.code, 'TOO_MANY_REQUESTS');

    const wrong = await call('/api/v1/auth/email/verify', { method: 'POST', body: { code: otherThan(code) } });
    assert.equal(wrong.status, 400);
    assert.equal(wrong.body.code, 'INCORRECT_CODE');
    assert.match(wrong.body.error, /2 tries left/);

    const ok = await call('/api/v1/auth/email/verify', { method: 'POST', body: { code } });
    assert.equal(ok.status, 200);
    const me = await call('/api/v1/users/me');
    assert.equal(me.body.emailVerified, true);
  });

  it('resets the password: code, then a one-time ticket', async () => {
    const asked = await call('/api/v1/auth/forgot-password', { method: 'POST', auth: false, body: { email } });
    assert.equal(asked.status, 200);
    assert.equal(asked.body.devCode, undefined);
    const code = await lastCode(email);

    const wrong = await call('/api/v1/auth/reset-password/verify-code', {
      method: 'POST',
      auth: false,
      body: { email, code: otherThan(code) },
    });
    assert.equal(wrong.body.code, 'INCORRECT_CODE');

    const checked = await call('/api/v1/auth/reset-password/verify-code', { method: 'POST', auth: false, body: { email, code } });
    assert.equal(checked.status, 200);
    const resetToken: string = checked.body.resetToken;
    assert.ok(resetToken && resetToken.length >= 20 && resetToken !== code);

    // Going back to the code screen cannot reuse the code: it was swapped for the ticket.
    const reused = await call('/api/v1/auth/reset-password/verify-code', { method: 'POST', auth: false, body: { email, code } });
    assert.equal(reused.status, 410);
    assert.equal(reused.body.code, 'CODE_EXPIRED');

    const withCode = await call('/api/v1/auth/reset-password', {
      method: 'POST',
      auth: false,
      body: { email, resetToken: `${code}${'0'.repeat(20)}`, password: 'N3wStr0ngPass!' },
    });
    assert.equal(withCode.status, 410, 'only the ticket sets a password');

    const reset = await call('/api/v1/auth/reset-password', {
      method: 'POST',
      auth: false,
      body: { email, resetToken, password: 'N3wStr0ngPass!' },
    });
    assert.equal(reset.status, 200);
    const again = await call('/api/v1/auth/reset-password', {
      method: 'POST',
      auth: false,
      body: { email, resetToken, password: 'An0therPass!' },
    });
    assert.equal(again.status, 410, 'a ticket works once');

    const oldLogin = await call('/api/v1/auth/login', { method: 'POST', auth: false, body: { email, password: 'Str0ngPass!' } });
    assert.equal(oldLogin.status, 401);
    const newLogin = await call('/api/v1/auth/login', { method: 'POST', auth: false, body: { email, password: 'N3wStr0ngPass!' } });
    assert.equal(newLogin.status, 200);
    token = newLogin.body.accessToken;
  });

  it('answers the same for unknown emails and sends nothing', async () => {
    const { testOutbox } = await import('../../src/lib/mailer/index.js');
    const before = testOutbox.length;
    const res = await call('/api/v1/auth/forgot-password', {
      method: 'POST',
      auth: false,
      body: { email: `nobody-${Date.now()}@example.com` },
    });
    assert.equal(res.status, 200);
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(testOutbox.length, before);
  });

  it('locks codes for ten minutes after three wrong guesses', async () => {
    const { testOutbox } = await import('../../src/lib/mailer/index.js');
    const victim = `ci-victim-${Date.now()}@example.com`;
    extraEmails.push(victim);
    await call('/api/v1/auth/register', {
      method: 'POST',
      auth: false,
      body: { fullName: 'CI Victim', email: victim, password: 'Str0ngPass!' },
    });
    await call('/api/v1/auth/forgot-password', { method: 'POST', auth: false, body: { email: victim } });
    const code = await lastCode(victim);
    const guess = (c: string) =>
      call('/api/v1/auth/reset-password/verify-code', { method: 'POST', auth: false, body: { email: victim, code: c } });

    assert.equal((await guess(otherThan(code))).body.code, 'INCORRECT_CODE');
    assert.equal((await guess(otherThan(code))).body.code, 'INCORRECT_CODE');
    const third = await guess(otherThan(code));
    assert.equal(third.status, 429);
    assert.equal(third.body.code, 'CODE_LOCKED');
    assert.match(third.body.error, /10 minutes/);

    const right = await guess(code);
    assert.equal(right.body.code, 'CODE_LOCKED', 'even the right code is refused while locked');

    // No new code can be sent while locked (the answer stays the same, but no email goes out).
    const before = testOutbox.length;
    const asked = await call('/api/v1/auth/forgot-password', { method: 'POST', auth: false, body: { email: victim } });
    assert.equal(asked.status, 200);
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(testOutbox.length, before);
  });

  it('returns the signed-in member', async () => {
    const me = await call('/api/v1/users/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.email, email);
    assert.equal(me.body.avatarUrl, null);
  });

  it('lists the seeded gym workouts with their exercises', async () => {
    const list = await call('/api/v1/workouts');
    assert.equal(list.status, 200);
    const upper = list.body.workouts.find((w: { name: string }) => w.name === 'Upper Body Power');
    assert.ok(upper, 'Upper Body Power is in the catalog');

    const detail = await call(`/api/v1/workouts/${upper.id}`);
    assert.equal(detail.status, 200);
    assert.ok(detail.body.exercises.length > 0);
  });

  it('stores a profile photo and serves it, and refuses non-images', async () => {
    const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const saved = await call('/api/v1/users/me/avatar', { method: 'PUT', body: { image: png } });
    assert.equal(saved.status, 200);
    assert.match(saved.body.avatarUrl, /^\/uploads\/avatars\/.+\.png$/);
    const file = await fetch(`${base}${saved.body.avatarUrl}`);
    assert.equal(file.status, 200);
    assert.equal(file.headers.get('content-type'), 'image/png');

    const bad = await call('/api/v1/users/me/avatar', {
      method: 'PUT',
      body: { image: Buffer.from('not an image').toString('base64') },
    });
    assert.equal(bad.status, 400);

    const removed = await call('/api/v1/users/me/avatar', { method: 'DELETE' });
    assert.equal(removed.body.avatarUrl, null);
  });

  it('saves and lists body measurements', async () => {
    const saved = await call('/api/v1/stats/measurements', {
      method: 'POST',
      body: { date: '2026-12-01', weightKg: 72.4, waistCm: 81 },
    });
    assert.equal(saved.status, 200);
    assert.equal(saved.body.entries[0].weightKg, 72.4);

    const overview = await call('/api/v1/stats/overview?date=2026-12-04&tzOffset=0');
    assert.equal(overview.status, 200);
    assert.equal(overview.body.weightKg, 72.4);
    assert.equal(overview.body.totalWorkouts, 0);
  });
});
