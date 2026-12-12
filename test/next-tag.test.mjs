import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decideTag } from '../scripts/next-tag.mjs';

test('the first version gets its tag', () => {
  assert.equal(decideTag('0.1.0', []).action, 'tag');
  assert.equal(decideTag('0.1.0', []).tag, 'v0.1.0');
});

test('an existing tag is skipped, never moved', () => {
  assert.equal(decideTag('0.1.0', ['v0.1.0']).action, 'skip');
  assert.equal(decideTag('0.1.0', ['v0.1.0', 'v0.2.0']).action, 'skip');
});

test('a higher version is tagged, compared as numbers', () => {
  assert.equal(decideTag('0.10.0', ['v0.9.0', 'v0.2.0']).action, 'tag');
  assert.equal(decideTag('1.0.0', ['v0.10.3']).action, 'tag');
});

test('a lower version is refused', () => {
  const result = decideTag('0.2.0', ['v0.10.0', 'v0.3.0']);
  assert.equal(result.action, 'refuse');
  assert.match(result.reason, /below the newest release, v0\.10\.0/);
});

test('tags that are not releases are ignored', () => {
  assert.equal(decideTag('0.1.0', ['v9.9.9-rc.1', 'latest', 'v10']).action, 'tag');
});

test('VERSION that is not a version is refused', () => {
  assert.equal(decideTag('1.2', []).action, 'refuse');
});
