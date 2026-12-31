import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SONGS_CATALOG, findSongById } from '../data/songsCatalog';
import { interpolateSky, splitWordUnits } from './syncEngine';

test('catalog contains all 6 unique songs with distinct themes and backdrops', () => {
  assert.equal(SONGS_CATALOG.length, 6);
  const ids = new Set(SONGS_CATALOG.map((s) => s.id));
  const backdrops = new Set(SONGS_CATALOG.map((s) => s.theme.backdropMode));
  const accents = new Set(SONGS_CATALOG.map((s) => s.theme.accent));
  const cardStyles = new Set(SONGS_CATALOG.map((s) => s.theme.cardStyle));

  assert.equal(ids.size, 6, 'all song ids must be unique');
  assert.equal(backdrops.size, 6, 'every song must have its own backdrop mode');
  assert.equal(accents.size, 6, 'every song must have its own accent color');
  assert.equal(cardStyles.size, 6, 'every song must have its own lyric card style');
});

test('every song has monotonic, gap-free, non-overlapping lines from 0 to duration', () => {
  for (const song of SONGS_CATALOG) {
    assert.ok(song.lines.length >= 20, `${song.id} should have full lyric lines`);
    assert.equal(song.lines[0].start, 0, `${song.id} must start at 0s`);
    assert.equal(
      song.lines[song.lines.length - 1].end,
      song.duration,
      `${song.id} must end at exact duration`
    );

    for (let i = 0; i < song.lines.length; i++) {
      const line = song.lines[i];
      assert.ok(
        line.end > line.start,
        `${song.id}:${line.id} must have positive duration`
      );
      assert.ok(
        line.words.length > 0,
        `${song.id}:${line.id} must have non-empty words`
      );
      if (i > 0) {
        assert.ok(
          Math.abs(line.start - song.lines[i - 1].end) < 0.05,
          `${song.id}:${line.id} should connect cleanly to previous line`
        );
      }
      for (const word of line.words) {
        assert.ok(word.end > word.start, `${song.id} word "${word.text}" positive duration`);
        assert.ok(word.syllables.length >= 1, `${song.id} word "${word.text}" units non-empty`);
      }
    }

    const skyStart = interpolateSky(song.skyKeyframes, 0);
    const skyEnd = interpolateSky(song.skyKeyframes, 1);
    assert.ok(skyStart.gradient.includes('linear-gradient'));
    assert.ok(skyEnd.gradient.includes('linear-gradient'));
  }
});

test('all 6 songs use Hinglish (latin script) with no Devanagari or Malayalam glyphs', () => {
  const indicRe = /[\u0900-\u097F\u0D00-\u0D7F]/;
  for (const song of SONGS_CATALOG) {
    assert.equal(song.theme.script, 'latin', `${song.id} should use latin script for Hinglish`);
    assert.equal(song.theme.scriptLabel, 'Hinglish', `${song.id} scriptLabel should be Hinglish`);
    assert.ok(!indicRe.test(song.subtitle), `${song.id} subtitle must be Hinglish`);
    for (const sec of song.sections) {
      assert.ok(!indicRe.test(sec.label), `${song.id} section label "${sec.label}" must be Hinglish`);
      assert.ok(!indicRe.test(sec.mood), `${song.id} section mood "${sec.mood}" must be Hinglish`);
    }
    for (const ch of song.navChapters) {
      assert.ok(!indicRe.test(ch.label), `${song.id} chapter label "${ch.label}" must be Hinglish`);
    }
    for (const line of song.lines) {
      for (const word of line.words) {
        assert.ok(!indicRe.test(word.text), `${song.id} word "${word.text}" must be Hinglish`);
      }
      if (line.note) {
        assert.ok(!indicRe.test(line.note), `${song.id} note "${line.note}" must be Hinglish`);
      }
    }
  }
  assert.ok(splitWordUnits('banjaare', 'latin').length >= 2);
  assert.deepEqual(splitWordUnits('शायर', 'devanagari'), ['शायर']);
  assert.deepEqual(splitWordUnits('കല്യാണി', 'malayalam'), ['കല്യാണി']);
  assert.equal(findSongById('unknown').id, 'bairan');
});

test('every song ships with a valid bundled MP3 file under public/', () => {
  for (const song of SONGS_CATALOG) {
    assert.ok(song.audioSrc, `${song.id} must define audioSrc`);
    assert.ok(song.audioSrc.startsWith('/assets/aistudio/'), `${song.id} audioSrc must use /assets/aistudio/`);
    assert.ok(song.audioSrc.endsWith('.mp3'), `${song.id} audioSrc must be an .mp3 file`);
    const diskPath = path.join(process.cwd(), 'public', song.audioSrc);
    assert.ok(fs.existsSync(diskPath), `${song.id} MP3 file missing at ${diskPath}`);
    const stats = fs.statSync(diskPath);
    assert.ok(stats.size > 100_000, `${song.id} MP3 file should be non-empty (${stats.size} bytes)`);
  }
});
