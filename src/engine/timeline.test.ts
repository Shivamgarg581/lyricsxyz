import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp,
  lerp,
  sstep,
  ease,
  parseHash,
  slugOf,
  storyP,
  sOfStoryP,
  vOfS,
  sOfV,
  hexToRgb,
  mixRgb,
  tornPath,
  S1,
  SA,
  HOLD_P,
} from './timeline';

test('clamp, lerp, ease, and sstep behave cleanly', () => {
  assert.equal(clamp(-2, 0, 1), 0);
  assert.equal(clamp(0.4, 0, 1), 0.4);
  assert.equal(clamp(5, 0, 1), 1);
  assert.equal(lerp(10, 20, 0.25), 12.5);
  assert.equal(sstep(0, 1, 0), 0);
  assert.equal(sstep(0, 1, 0.5), 0.5);
  assert.equal(sstep(0, 1, 1), 1);
  assert.equal(ease(0), 0);
  assert.equal(ease(0.5), 0.5);
  assert.equal(ease(1), 1);
});

test('hash routing maps sections and project slugs accurately', () => {
  assert.deepEqual(parseHash(''), { sec: 'top' });
  assert.deepEqual(parseHash('#top'), { sec: 'top' });
  assert.deepEqual(parseHash('#work'), { sec: 'work' });
  assert.deepEqual(parseHash('#qdsac'), { sec: 'club' });
  assert.deepEqual(parseHash('#activity'), { sec: 'act' });
  assert.deepEqual(parseHash('#recognition'), { sec: 'rec' });
  assert.deepEqual(parseHash('#contact'), { sec: 'contact' });
  assert.deepEqual(parseHash('#work/scory-ib'), { sec: 'work', det: 0 });
  assert.deepEqual(parseHash('#work/celk'), { sec: 'work', det: 1 });
  assert.deepEqual(parseHash('#work/grand-peninsula'), { sec: 'work', det: 5 });
  assert.deepEqual(parseHash('#work/missing'), { sec: null });
  assert.equal(slugOf(3), 'type-gradients');
});

test('timeline story progress and scroll-velocity mappings are invertible', () => {
  assert.equal(storyP(0), 0);
  assert.equal(storyP(S1), HOLD_P);
  assert.equal(storyP(0.7), HOLD_P);
  assert.equal(storyP(SA), HOLD_P);
  assert.equal(storyP(1), 1);
  assert.ok(Math.abs(sOfStoryP(storyP(0.25)) - 0.25) < 1e-9);
  assert.ok(Math.abs(sOfStoryP(storyP(0.95)) - 0.95) < 1e-9);

  for (const s of [0, 0.2, 0.5, 0.65, 0.8, 0.92, 1]) {
    assert.ok(Math.abs(sOfV(vOfS(s)) - s) < 1e-9);
  }
});

test('color interpolation produces valid RGB triples', () => {
  assert.deepEqual(hexToRgb('#aebbe8'), [174, 187, 232]);
  assert.deepEqual(mixRgb([0, 0, 0], [100, 200, 50], 0.5), [50, 100, 25]);
});

test('tornPath generates a closed SVG polygon deterministically', () => {
  const p1 = tornPath(300, 200, 42, 0, 8, 12);
  const p2 = tornPath(300, 200, 42, 0, 8, 12);
  assert.equal(p1, p2);
  assert.ok(p1.startsWith('M'));
  assert.ok(p1.endsWith('Z'));
  assert.ok(p1.includes('L'));
});
