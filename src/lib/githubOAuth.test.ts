import assert from 'node:assert/strict';
import test from 'node:test';
import {
  consumeOAuthState,
  createOAuthState,
  deleteGithubSession,
  getGithubRedirectUri,
  getGithubSession,
  saveGithubSession,
} from './githubOAuth.ts';

test('createOAuthState and consumeOAuthState enforce single-use browser-bound CSRF protection', () => {
  const { state, nonce } = createOAuthState();
  assert.equal(consumeOAuthState(state, 'wrong-nonce'), false);
  // Once consumed (even on failed nonce), state cannot be replayed
  assert.equal(consumeOAuthState(state, nonce), false);

  const valid = createOAuthState();
  assert.equal(consumeOAuthState(valid.state, valid.nonce), true);
  // Replay must fail
  assert.equal(consumeOAuthState(valid.state, valid.nonce), false);
});

test('server-side GitHub OAuth session store handles save, read, and delete', () => {
  const sid = 'test-session-id-abc';
  saveGithubSession(sid, 'gho_example_token_placeholder', 'octocat');
  const session = getGithubSession(sid);
  assert.ok(session);
  assert.equal(session.login, 'octocat');
  deleteGithubSession(sid);
  assert.equal(getGithubSession(sid), null);
});

test('getGithubRedirectUri derives from APP_URL without trailing slash duplicates', () => {
  const prev = process.env['APP_URL'];
  try {
    process.env['APP_URL'] = 'https://example.run.app/';
    assert.equal(getGithubRedirectUri('/auth/callback'), 'https://example.run.app/auth/callback');
  } finally {
    if (prev === undefined) delete process.env['APP_URL'];
    else process.env['APP_URL'] = prev;
  }
});
