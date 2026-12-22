import test from 'node:test';
import assert from 'node:assert/strict';
import { contactSubmissionSchema, isSafeUrl, sanitizeCsvLine } from './validation';

test('isSafeUrl allows https, http, mailto, and relative paths', () => {
  assert.equal(isSafeUrl('https://github.com/user'), true);
  assert.equal(isSafeUrl('http://localhost:3000'), true);
  assert.equal(isSafeUrl('mailto:hello@example.com'), true);
  assert.equal(isSafeUrl('/src/assets/images/test.jpg'), true);
  assert.equal(isSafeUrl(''), true);
});

test('isSafeUrl blocks javascript, data, and protocol-relative URLs', () => {
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeUrl('//evil.example/script.js'), false);
});

test('contactSubmissionSchema rejects invalid email and honeypot fills', () => {
  const badEmail = contactSubmissionSchema.safeParse({
    name: 'Ada',
    email: 'not-an-email',
    subject: 'Hi',
    message: 'Testing message validation length.',
    website: '',
  });
  assert.equal(badEmail.success, false);

  const bot = contactSubmissionSchema.safeParse({
    name: 'Bot',
    email: 'bot@example.com',
    subject: 'Spam',
    message: 'Buy something right now from spam link.',
    website: 'https://spam.example',
  });
  assert.equal(bot.success, false);
});

test('sanitizeCsvLine trims and filters empty entries', () => {
  assert.deepEqual(sanitizeCsvLine(' Python, , Deep Learning , React '), ['Python', 'Deep Learning', 'React']);
});
