import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDuration, humanDuration } from './time.js';

test('parseDuration accepts supported time units', () => {
  assert.equal(parseDuration('10m'), 600_000);
  assert.equal(parseDuration('2h'), 7_200_000);
  assert.equal(parseDuration('1d'), 86_400_000);
});

test('parseDuration rejects invalid and out-of-range values', () => {
  assert.equal(parseDuration('10 minutes'), null);
  assert.equal(parseDuration('0s'), null);
  assert.equal(parseDuration('29d', { max: 28 * 86_400_000 }), null);
});

test('humanDuration formats a readable duration', () => {
  assert.equal(humanDuration(90_000), '1m 30s');
  assert.equal(humanDuration(0), '0s');
});
