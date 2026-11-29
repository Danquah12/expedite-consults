import test from 'node:test';
import assert from 'node:assert/strict';
import {
  usernameKey,
  validateRegistrationInput,
  validateProfilePatch,
} from './validation.mjs';

test('AUTH-01 & PROF-01: validateRegistrationInput enforces email, strong password, and valid username', () => {
  const bad = validateRegistrationInput({
    email: 'invalid-email',
    password: 'short',
    username: 'a!',
    displayName: '',
  });
  assert.equal(bad.valid, false);
  assert.equal(bad.errors.length, 4);

  const good = validateRegistrationInput({
    email: '  Alex@VibeLoop.App ',
    password: 'SecurePass99',
    username: '@Alex_Builds',
    displayName: 'Alex Rivera',
  });
  assert.equal(good.valid, true);
  assert.equal(good.sanitized.email, 'alex@vibeloop.app');
  assert.equal(good.sanitized.username, 'Alex_Builds');
  assert.equal(good.sanitized.usernameLower, 'alex_builds');
});

test('PROF-01: usernameKey compares usernames case-insensitively like citext', () => {
  assert.equal(usernameKey('@Maya_Motion'), usernameKey('maya_motion'));
});

test('PROF-01: validateProfilePatch validates bio length and privacy enum', () => {
  const tooLongBio = validateProfilePatch({ bio: 'x'.repeat(161), privacy: 'private' });
  assert.equal(tooLongBio.valid, false);

  const valid = validateProfilePatch({
    displayName: 'Maya Lin',
    username: 'maya.lin',
    bio: 'Filmmaker & Educator',
    privacy: 'private',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.patch.privacy, 'private');
});
