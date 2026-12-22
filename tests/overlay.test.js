import test from 'node:test';
import assert from 'node:assert/strict';
import { createOverlay } from '../src/activities/overlay.js';

const fakeRoot = () => ({ hidden: true, innerHTML: '', replaceChildren() {}, appendChild() {}, ownerDocument: null });

test('a second activity cannot open while one is pending', async () => {
  let finish;
  const ov = createOverlay(fakeRoot(), { dev: () => new Promise((r) => { finish = r; }) });
  const first = ov.open('dev', {});
  assert.equal(ov.open('dev', {}), null);
  assert.equal(ov.isOpen(), true);
  finish({ gain: 12 });
  assert.deepEqual(await first, { gain: 12 });
  assert.equal(ov.isOpen(), false);
});
test('close() resolves the open activity with gain 0', async () => {
  const ov = createOverlay(fakeRoot(), { sleep: () => new Promise(() => {}) });
  const p = ov.open('sleep', {});
  ov.close();
  assert.deepEqual(await p, { gain: 0 });
  assert.equal(ov.isOpen(), false);
});
test('an activity closed early that finishes later does not end the next one', async () => {
  let lateFinish;
  const ov = createOverlay(fakeRoot(), {
    dev: () => new Promise((r) => { lateFinish = r; }),
    sleep: () => new Promise(() => {}),
  });
  ov.open('dev', {});
  ov.close();
  const second = ov.open('sleep', {});
  lateFinish({ gain: 40 });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(ov.isOpen(), true);
  ov.close();
  assert.deepEqual(await second, { gain: 0 });
});
