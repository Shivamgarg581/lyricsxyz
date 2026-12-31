import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSyllableFill,
  findActiveLine,
  findActiveSection,
  findActiveWord,
  formatTime,
  interpolateSky,
  progressToTime,
  splitSyllables,
  timeToProgress,
  tornPath,
  computeLineMotion,
  mapTimeToScrollY,
  mapScrollYToTime,
  pickEntryDir,
} from './syncEngine';
import { LYRIC_LINES, SKY_KEYFRAMES, SONG_META, SONG_SECTIONS } from '../data/bairanLyrics';

test('audio timeline progress conversion is invertible and clamped', () => {
  const d = SONG_META.duration;
  assert.equal(timeToProgress(-5, d), 0);
  assert.equal(timeToProgress(d + 20, d), 1);
  assert.equal(progressToTime(-1, d), 0);
  assert.equal(progressToTime(2, d), d);
  for (const t of [0, 6.49, 25.39, 60.47, 100.99, 130.65, d]) {
    const p = timeToProgress(t, d);
    assert.ok(Math.abs(progressToTime(p, d) - t) < 1e-9);
  }
});

test('lyric lines cover the full song monotonically without overlaps or gaps', () => {
  assert.ok(LYRIC_LINES.length > 40);
  assert.equal(LYRIC_LINES[0].start, 0);
  assert.equal(LYRIC_LINES[LYRIC_LINES.length - 1].end, SONG_META.duration);
  for (let i = 0; i < LYRIC_LINES.length; i++) {
    const line = LYRIC_LINES[i];
    assert.ok(line.end > line.start, `Line ${line.id} must have positive duration`);
    assert.ok(line.words.length > 0, `Line ${line.id} must have words`);
    if (i > 0) {
      assert.ok(
        Math.abs(line.start - LYRIC_LINES[i - 1].end) < 0.05,
        `Line ${line.id} should connect smoothly to previous line`
      );
    }
    for (let j = 0; j < line.words.length; j++) {
      const w = line.words[j];
      assert.ok(w.end > w.start, `Word "${w.text}" must have positive duration`);
      assert.ok(w.syllables.length >= 1, `Word "${w.text}" must have syllables`);
    }
  }
});

test('findActiveLine, findActiveWord, and findActiveSection resolve real timestamps', () => {
  const intro = findActiveLine(LYRIC_LINES, 2.0);
  assert.equal(intro.line?.id, 'intro-0');

  const v1 = findActiveLine(LYRIC_LINES, 9.0);
  assert.equal(v1.line?.id, 'v1-2');
  const w = findActiveWord(v1.line, 9.5);
  assert.ok(w.word !== null);

  const bridge = findActiveSection(SONG_SECTIONS, 102.0);
  assert.equal(bridge?.id, 'bridge');

  const chorus2 = findActiveLine(LYRIC_LINES, 74.0);
  assert.equal(chorus2.line?.id, 'c2-4');

  const finale = findActiveLine(LYRIC_LINES, 145.0);
  assert.equal(finale.line?.id, 'end-0');
});

test('syllable splitter and progressive fill work accurately', () => {
  assert.deepEqual(splitSyllables('re'), ['re']);
  const syls = splitSyllables('banjaare');
  assert.ok(syls.length >= 2);
  const word = { start: 10, end: 12, syllables: ['ban', 'jaa', 're'] };
  assert.deepEqual(computeSyllableFill(word, 9), [0, 0, 0]);
  assert.deepEqual(computeSyllableFill(word, 12.5), [1, 1, 1]);
  const mid = computeSyllableFill(word, 11);
  assert.equal(mid[0], 1);
  assert.ok(mid[1] > 0 && mid[1] < 1);
  assert.equal(mid[2], 0);
});

test('sky transitions from light dawn to dark starry night', () => {
  const dawn = interpolateSky(SKY_KEYFRAMES, 0);
  const night = interpolateSky(SKY_KEYFRAMES, 1);
  assert.equal(dawn.isDark, false);
  assert.equal(night.isDark, true);
  assert.equal(dawn.star, 0);
  assert.equal(night.star, 1);
});

test('formatTime formats MM:SS cleanly', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(6.49), '00:06');
  assert.equal(formatTime(75.9), '01:15');
  assert.equal(formatTime(150.54), '02:30');
});

test('tornPath stays finite and closed', () => {
  const d = tornPath(520, 220, 17, 0, 10, 10);
  assert.ok(d.startsWith('M') && d.endsWith('Z'));
  assert.ok(!d.includes('NaN'));
});

test('computeLineMotion settles at center and flies in from distinct directions', () => {
  const center = computeLineMotion(0, 'left', 1.2);
  assert.equal(center.tx, 0);
  assert.equal(center.ty, 0);
  assert.equal(center.rot, 1.2);
  assert.equal(center.scale, 1);
  assert.equal(center.isFocus, true);

  const fromLeft = computeLineMotion(-1, 'left', 0);
  const fromRight = computeLineMotion(-1, 'right', 0);
  const fromDiag = computeLineMotion(-1, 'diag-left', 0);
  assert.ok(fromLeft.tx < -100);
  assert.ok(fromRight.tx > 100);
  assert.ok(fromDiag.tx < -100 && fromDiag.ty > 30);
  assert.equal(pickEntryDir(0), 'left');
  assert.notEqual(pickEntryDir(0), pickEntryDir(1));
});

test('piecewise-linear scrollY <-> time mapping is exact and invertible', () => {
  const anchors = [
    { time: 0, y: 0 },
    { time: 10, y: 400 },
    { time: 30, y: 1600 },
    { time: 60, y: 2800 },
  ];
  assert.equal(mapTimeToScrollY(anchors, -5), 0);
  assert.equal(mapTimeToScrollY(anchors, 5), 200);
  assert.equal(mapTimeToScrollY(anchors, 20), 1000);
  assert.equal(mapTimeToScrollY(anchors, 100), 2800);
  for (const t of [0, 3.5, 10, 17.2, 30, 48, 60]) {
    const y = mapTimeToScrollY(anchors, t);
    assert.ok(Math.abs(mapScrollYToTime(anchors, y) - t) < 1e-6);
  }
});
