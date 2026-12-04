import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { registerSchema } from '../../src/modules/auth/auth.schemas.js';
import { measurementSchema } from '../../src/modules/stats/stats.schemas.js';
import { avatarSchema, updateProfileSchema } from '../../src/modules/users/users.schemas.js';

describe('request validation', () => {
  it('accepts a normal sign-up and rejects a weak password or bad email', () => {
    assert.ok(registerSchema.safeParse({ fullName: 'Alex Morgan', email: 'alex@example.com', password: 'Str0ngPass!' }).success);
    assert.ok(!registerSchema.safeParse({ fullName: 'Alex Morgan', email: 'alex@example.com', password: '123' }).success);
    assert.ok(!registerSchema.safeParse({ fullName: 'Alex Morgan', email: 'not-an-email', password: 'Str0ngPass!' }).success);
  });

  it('needs at least one value for a body measurement', () => {
    assert.ok(measurementSchema.safeParse({ date: '2026-12-04', weightKg: 72.4 }).success);
    assert.ok(!measurementSchema.safeParse({ date: '2026-12-04' }).success);
    assert.ok(!measurementSchema.safeParse({ date: '2026-12-04', weightKg: 5 }).success);
  });

  it('only takes base64 for a profile photo', () => {
    assert.ok(avatarSchema.safeParse({ image: 'iVBORw0KGgo=' }).success);
    assert.ok(!avatarSchema.safeParse({ image: 'data:image/png;base64,iVBOR' }).success);
    assert.ok(!avatarSchema.safeParse({ image: '' }).success);
  });

  it('refuses an empty profile update and impossible values', () => {
    assert.ok(updateProfileSchema.safeParse({ fullName: 'Alex' }).success);
    assert.ok(!updateProfileSchema.safeParse({}).success);
    assert.ok(!updateProfileSchema.safeParse({ heightCm: 900 }).success);
  });
});
