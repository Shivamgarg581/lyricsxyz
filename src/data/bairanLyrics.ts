import {
  LyricLine,
  SkyStop,
  SongSection,
  WordCue,
  WordMotion,
  WordStyle,
  rng,
  splitSyllables,
  syllableWeight,
} from '../engine/syncEngine';

export const SONG_META = {
  title: 'Bairan',
  artist: 'Banjaare',
  subtitle: 'Animated Love Story · Hinglish Lyric Scroll',
  audioSrc:
    '/assets/aistudio/Bairan___Animated_Love_Story_Banjaare__Official_Video__4dbe8cf5.mp3',
  duration: 150.543673,
};

export const SONG_SECTIONS: SongSection[] = [
  { id: 'intro', label: 'Intro', start: 0, end: 6.49, mood: 'Dawn flute' },
  { id: 'verse1', label: 'Verse 1', start: 6.49, end: 20.63, mood: 'Morning memory' },
  { id: 'chorus1', label: 'Chorus', start: 20.63, end: 34.4, mood: 'Longing' },
  { id: 'interlude1', label: 'Flute', start: 34.4, end: 47.4, mood: 'Golden interlude' },
  { id: 'verse2', label: 'Verse 2', start: 47.4, end: 69.31, mood: 'Sunset wanderer' },
  { id: 'chorus2', label: 'Chorus 2', start: 69.31, end: 82.4, mood: 'Dusk echo' },
  { id: 'interlude2', label: 'Drift', start: 82.4, end: 95.79, mood: 'Twilight hum' },
  { id: 'bridge', label: 'Bridge', start: 95.79, end: 116.65, mood: 'Vow in the dark' },
  { id: 'outro', label: 'Finale', start: 116.65, end: 150.543673, mood: 'Starry night' },
];

export const SKY_KEYFRAMES: SkyStop[] = [
  {
    p: 0.0,
    stops: ['#aebbe8', '#cfd2ee', '#f1dccf', '#f8cbab'],
    ink: '#16161d',
    star: 0,
    glow: 0.35,
    tint: 0,
  },
  {
    p: 0.14,
    stops: ['#84b0ec', '#b2cdf2', '#dae6f4', '#f6e7dc'],
    ink: '#16161d',
    star: 0,
    glow: 0.15,
    tint: 0,
  },
  {
    p: 0.28,
    stops: ['#8aa7e0', '#bfc8e4', '#e8d2c6', '#f7c5a6'],
    ink: '#16161d',
    star: 0.05,
    glow: 0.42,
    tint: 0.02,
  },
  {
    p: 0.42,
    stops: ['#5e6ea8', '#a08eb0', '#e3a588', '#f6be84'],
    ink: '#1c1826',
    star: 0.2,
    glow: 0.65,
    tint: 0.08,
  },
  {
    p: 0.56,
    stops: ['#2f356a', '#6d4c7a', '#bd6c72', '#e89578'],
    ink: '#f6f1e4',
    star: 0.55,
    glow: 0.48,
    tint: 0.2,
  },
  {
    p: 0.72,
    stops: ['#181c42', '#312f62', '#5c416e', '#946276'],
    ink: '#f6f1e4',
    star: 0.82,
    glow: 0.22,
    tint: 0.3,
  },
  {
    p: 0.86,
    stops: ['#0d102a', '#171c40', '#232650', '#3a3458'],
    ink: '#f6f1e4',
    star: 1,
    glow: 0.1,
    tint: 0.36,
  },
  {
    p: 1.0,
    stops: ['#07091b', '#0d112b', '#141938', '#1d2144'],
    ink: '#f6f1e4',
    star: 1,
    glow: 0.05,
    tint: 0.42,
  },
];

interface WordOverride {
  scale?: number;
  style?: WordStyle;
  motion?: WordMotion;
  rot?: number;
  dy?: number;
  dx?: number;
}

const MOTIONS: WordMotion[] = ['rise', 'drift', 'swing', 'snap', 'zoom', 'ink'];

function makeWords(
  lineText: string,
  start: number,
  end: number,
  seed: number,
  overrides: Record<number, WordOverride> = {}
): WordCue[] {
  const tokens = lineText.trim().split(/\s+/);
  const r = rng(seed);
  const weights = tokens.map((t, idx) => {
    const ov = overrides[idx];
    const base = syllableWeight(t);
    return ov?.style === 'hero' ? base * 1.18 : base;
  });
  const totalW = weights.reduce((a, b) => a + b, 0);
  let cursor = start;
  return tokens.map((text, idx) => {
    const span = ((end - start) * weights[idx]) / totalW;
    const wStart = cursor;
    const wEnd = idx === tokens.length - 1 ? end : cursor + span;
    cursor = wEnd;
    const ov = overrides[idx] || {};
    const autoMotion = MOTIONS[(seed + idx * 3) % MOTIONS.length];
    return {
      text,
      syllables: splitSyllables(text),
      start: Number(wStart.toFixed(3)),
      end: Number(wEnd.toFixed(3)),
      dx: ov.dx ?? Math.round((r() - 0.5) * 14),
      dy: ov.dy ?? Math.round((r() - 0.5) * 12),
      scale: ov.scale ?? Number((0.92 + r() * 0.24).toFixed(2)),
      rot: ov.rot ?? Number(((r() - 0.5) * 4.5).toFixed(2)),
      motion: ov.motion ?? autoMotion,
      style: ov.style ?? 'normal',
    };
  });
}

function line(
  id: string,
  section: LyricLine['section'],
  start: number,
  end: number,
  text: string,
  paper: LyricLine['paper'],
  align: LyricLine['align'],
  seed: number,
  overrides: Record<number, WordOverride> = {},
  note?: string
): LyricLine {
  return {
    id,
    section,
    start,
    end,
    paper,
    align,
    note,
    words: makeWords(text, start, end, seed, overrides),
  };
}

/**
 * Full Hinglish choreography synced directly to the verified MP3 + SRT timestamps.
 * Audio duration: 150.54s.
 */
export const LYRIC_LINES: LyricLine[] = [
  // Intro flute breath
  line(
    'intro-0',
    'intro',
    0.0,
    6.49,
    'Bairan',
    'paper',
    'center',
    101,
    {
      0: { scale: 1.55, style: 'hero', motion: 'zoom', rot: -1.5, dy: -6 },
    },
    'Banjaare · Press play to drift dawn to night'
  ),

  // Verse 1 (06.49 – 20.63)
  line('v1-1', 'verse1', 6.49, 8.53, 'Manne saambh-saambh raakhe', 'paper', 'left', 11, {
    1: { scale: 1.24, style: 'accent', motion: 'drift', rot: -2.2 },
    2: { scale: 1.08, motion: 'rise' },
  }),
  line('v1-2', 'verse1', 8.53, 10.75, 'tere jhaanjhara ke jode', 'grid', 'right', 12, {
    1: { scale: 1.38, style: 'hero', motion: 'swing', rot: 2.1 },
    3: { scale: 1.16, style: 'accent', motion: 'rise' },
  }),
  line('v1-3', 'verse1', 10.75, 11.97, 'Meri gel ro-ro ye bhi', 'paper', 'left', 13, {
    2: { scale: 1.28, style: 'vermilion', motion: 'snap', rot: -2.6 },
  }),
  line('v1-4', 'verse1', 11.97, 13.79, 'chhori baawle se hore', 'lilac', 'center', 14, {
    1: { scale: 1.42, style: 'hero', motion: 'zoom', rot: -1.8 },
  }),
  line('v1-5', 'verse1', 13.79, 15.44, 'Manne aaye jaave khyaal tere', 'paper', 'right', 15, {
    3: { scale: 1.32, style: 'accent', motion: 'drift', rot: 1.6 },
  }),
  line('v1-6', 'verse1', 15.44, 17.29, 'khaaye jaave khyaal tere', 'grid', 'left', 16, {
    0: { scale: 1.3, style: 'vermilion', motion: 'snap', rot: -2.4 },
    2: { scale: 1.22, style: 'accent', motion: 'ink' },
  }),
  line('v1-7', 'verse1', 17.29, 18.77, 'Jeen konya deti haaye...', 'paper', 'center', 17, {
    3: { scale: 1.36, style: 'whisper', motion: 'drift', rot: 3.2 },
  }),
  line('v1-8', 'verse1', 18.77, 20.63, 'bairi tanhaai manne', 'verm', 'center', 18, {
    0: { scale: 1.28, style: 'accent', motion: 'snap', rot: -1.4 },
    1: { scale: 1.5, style: 'hero', motion: 'zoom', rot: 1.2 },
  }),

  // Chorus 1 (20.63 – 34.40)
  line('c1-1', 'chorus1', 20.63, 22.15, 'Geeta mein gaai kade', 'paper', 'left', 21, {
    0: { scale: 1.26, style: 'accent', motion: 'rise' },
    2: { scale: 1.32, style: 'hero', motion: 'swing', rot: -1.8 },
  }),
  line('c1-2', 'chorus1', 22.15, 24.11, 'chhaati ke lagaai manne', 'verm', 'right', 22, {
    0: { scale: 1.38, style: 'hero', motion: 'zoom', rot: 1.5 },
    2: { scale: 1.2, style: 'accent', motion: 'ink' },
  }),
  line('c1-3', 'chorus1', 24.11, 25.39, 'Jit bhi gaya re', 'lilac', 'left', 23, {
    0: { scale: 1.24, motion: 'drift' },
    3: { scale: 1.18, style: 'whisper', motion: 'swing' },
  }),
  line('c1-4', 'chorus1', 25.39, 26.93, 'teri yaad khadi paai manne', 'paper', 'center', 24, {
    1: { scale: 1.46, style: 'hero', motion: 'ink', rot: -1.6 },
    3: { scale: 1.22, style: 'vermilion', motion: 'rise' },
  }),
  line('c1-5', 'chorus1', 26.93, 28.71, 'Saambh-saambh raakhi bahut', 'grid', 'right', 25, {
    0: { scale: 1.3, style: 'accent', motion: 'drift', rot: -2 },
  }),
  line('c1-6', 'chorus1', 28.71, 30.41, 'chhaati ke lagaai manne', 'paper', 'left', 26, {
    0: { scale: 1.36, style: 'hero', motion: 'zoom', rot: 1.7 },
  }),
  line('c1-7', 'chorus1', 30.41, 31.95, 'Jit bhi gaya re', 'lilac', 'center', 27, {
    2: { scale: 1.3, style: 'accent', motion: 'drift' },
  }),
  line('c1-8', 'chorus1', 31.95, 34.4, 'teri yaad khadi paai manne', 'verm', 'center', 28, {
    1: { scale: 1.48, style: 'hero', motion: 'zoom', rot: -1.2 },
  }),

  // Flute Interlude 1 (34.40 – 47.40)
  line(
    'int-1',
    'interlude1',
    34.4,
    47.4,
    'Ho... bansuri ki dhun',
    'none',
    'center',
    29,
    {
      0: { scale: 1.45, style: 'hero', motion: 'drift', rot: -2 },
      1: { scale: 0.96, style: 'whisper', motion: 'drift' },
      2: { scale: 0.92, style: 'whisper', motion: 'rise' },
      3: { scale: 1.15, style: 'accent', motion: 'swing' },
    },
    'Instrumental flute interlude'
  ),

  // Verse 2 (47.40 – 69.31)
  line('v2-0', 'verse2', 47.4, 48.07, 'Ho...', 'none', 'center', 30, {
    0: { scale: 1.5, style: 'hero', motion: 'zoom', rot: -1 },
  }),
  line('v2-1', 'verse2', 48.07, 49.69, 'Maarya-maarya phire dekh', 'paper', 'left', 31, {
    0: { scale: 1.28, style: 'vermilion', motion: 'snap', rot: -2.5 },
  }),
  line('v2-2', 'verse2', 49.69, 51.35, 'haal tu bichaare ka', 'ink', 'right', 32, {
    2: { scale: 1.38, style: 'hero', motion: 'drift', rot: 2 },
  }),
  line('v2-3', 'verse2', 51.35, 52.97, 'Tere bina jeena bhi', 'paper', 'left', 33, {
    2: { scale: 1.32, style: 'accent', motion: 'ink' },
  }),
  line('v2-4', 'verse2', 52.97, 54.53, 'ke jeena banjaare ka', 'verm', 'center', 34, {
    2: { scale: 1.52, style: 'hero', motion: 'zoom', rot: -1.4 },
  }),
  line('v2-5', 'verse2', 54.53, 56.17, 'Khoya rahoon yaad teri', 'lilac', 'right', 35, {
    0: { scale: 1.26, style: 'whisper', motion: 'drift' },
    2: { scale: 1.34, style: 'accent', motion: 'rise' },
  }),
  line('v2-6', 'verse2', 56.17, 59.03, 'kar ke naadaaniyan', 'paper', 'left', 36, {
    2: { scale: 1.46, style: 'hero', motion: 'swing', rot: 2.3 },
  }),
  line('v2-7', 'verse2', 59.03, 60.47, 'Batuye mein raakhoon teri', 'grid', 'right', 37, {
    0: { scale: 1.24, style: 'accent', motion: 'rise' },
  }),
  line('v2-8', 'verse2', 60.47, 62.57, 'saambh ke nishaaniyan', 'paper', 'center', 38, {
    2: { scale: 1.42, style: 'hero', motion: 'ink', rot: -1.5 },
  }),
  line('v2-9', 'verse2', 62.57, 63.89, 'Tere bina kaal horya', 'ink', 'left', 39, {
    2: { scale: 1.34, style: 'vermilion', motion: 'snap' },
  }),
  line('v2-10', 'verse2', 63.89, 65.79, 'theek konya haal mera', 'paper', 'right', 40, {
    1: { scale: 1.24, motion: 'drift' },
  }),
  line('v2-11', 'verse2', 65.79, 67.35, 'Haath jodoon Raam dede', 'ink', 'left', 41, {
    2: { scale: 1.42, style: 'hero', motion: 'rise', rot: -1.1 },
  }),
  line('v2-12', 'verse2', 67.35, 69.31, 'saansa te rihaai manne', 'verm', 'center', 42, {
    2: { scale: 1.48, style: 'hero', motion: 'zoom', rot: 1.4 },
  }),

  // Chorus 2 (69.31 – 82.40)
  line('c2-1', 'chorus2', 69.31, 70.83, 'Geeta mein gaai kade', 'ink', 'left', 51, {
    2: { scale: 1.32, style: 'hero', motion: 'swing' },
  }),
  line('c2-2', 'chorus2', 70.83, 72.49, 'chhaati ke lagaai manne', 'verm', 'right', 52, {
    0: { scale: 1.36, style: 'hero', motion: 'zoom' },
  }),
  line('c2-3', 'chorus2', 72.49, 73.69, 'Jit bhi gaya re', 'lilac', 'left', 53, {
    0: { scale: 1.25, style: 'accent', motion: 'drift' },
  }),
  line('c2-4', 'chorus2', 73.69, 75.43, 'teri yaad khadi paai manne', 'ink', 'center', 54, {
    1: { scale: 1.46, style: 'hero', motion: 'ink' },
  }),
  line('c2-5', 'chorus2', 75.43, 77.13, 'Saambh-saambh raakhi bahut', 'paper', 'right', 55, {
    0: { scale: 1.28, style: 'accent', motion: 'drift' },
  }),
  line('c2-6', 'chorus2', 77.13, 78.97, 'chhaati ke lagaai re', 'ink', 'left', 56, {
    0: { scale: 1.34, style: 'hero', motion: 'zoom' },
  }),
  line('c2-7', 'chorus2', 78.97, 80.15, 'Jit bhi gaya re', 'none', 'center', 57, {
    2: { scale: 1.32, style: 'accent', motion: 'drift' },
  }),
  line('c2-8', 'chorus2', 80.15, 82.4, 'teri yaad khadi paai re', 'verm', 'center', 58, {
    1: { scale: 1.48, style: 'hero', motion: 'zoom', rot: -1.4 },
  }),

  // Twilight Humming / Interlude 2 (82.40 – 95.79)
  line(
    'int-2',
    'interlude2',
    82.4,
    95.79,
    'Aaa... haa... o...',
    'none',
    'center',
    59,
    {
      0: { scale: 1.3, style: 'whisper', motion: 'drift', dx: -24 },
      1: { scale: 1.45, style: 'accent', motion: 'drift', dy: 8 },
      2: { scale: 1.55, style: 'hero', motion: 'zoom', dx: 24 },
    },
    'Dusk vocal drift'
  ),

  // Bridge (95.79 – 116.65)
  line('b-1', 'bridge', 95.79, 97.79, 'Je tu thodi ghabra jya', 'ink', 'left', 61, {
    3: { scale: 1.36, style: 'hero', motion: 'swing', rot: -1.9 },
  }),
  line('b-2', 'bridge', 97.79, 99.45, 'meri yaad tanne aa jya', 'none', 'right', 62, {
    1: { scale: 1.4, style: 'accent', motion: 'drift' },
  }),
  line('b-3', 'bridge', 99.45, 100.99, 'Tu de diye aawaaz re main', 'ink', 'left', 63, {
    3: { scale: 1.38, style: 'hero', motion: 'zoom' },
  }),
  line('b-4', 'bridge', 100.99, 103.57, 'aa jaaunga', 'verm', 'center', 64, {
    0: { scale: 1.34, style: 'accent', motion: 'rise' },
    1: { scale: 1.62, style: 'hero', motion: 'zoom', rot: -1.2 },
  }),
  line('b-5', 'bridge', 103.57, 105.05, 'Todoon duniya ki reet', 'ink', 'right', 65, {
    0: { scale: 1.38, style: 'vermilion', motion: 'snap', rot: -2.2 },
    3: { scale: 1.28, style: 'accent', motion: 'rise' },
  }),
  line('b-6', 'bridge', 105.05, 106.73, 're ke haar re ke jeet', 'none', 'left', 66, {
    2: { scale: 1.28, style: 'whisper', motion: 'drift' },
    5: { scale: 1.38, style: 'accent', motion: 'zoom' },
  }),
  line('b-7', 'bridge', 106.73, 107.87, 'Manne chahiye teri preet', 'ink', 'center', 67, {
    3: { scale: 1.46, style: 'hero', motion: 'ink' },
  }),
  line('b-8', 'bridge', 107.87, 110.2, 'main nibha jaaunga', 'verm', 'center', 68, {
    1: { scale: 1.4, style: 'hero', motion: 'zoom' },
    2: { scale: 1.32, style: 'accent', motion: 'rise' },
  }),
  line('b-9', 'bridge', 110.2, 111.55, 'Dekh baawla bana gi', 'none', 'left', 69, {
    1: { scale: 1.42, style: 'hero', motion: 'swing', rot: -2 },
  }),
  line('b-10', 'bridge', 111.55, 113.11, 'manne likhna sikha gi haaye...', 'ink', 'right', 70, {
    1: { scale: 1.34, style: 'accent', motion: 'ink' },
    4: { scale: 1.26, style: 'whisper', motion: 'drift' },
  }),
  line('b-11', 'bridge', 113.11, 114.83, 'noch-noch khaa gi teri', 'none', 'left', 71, {
    0: { scale: 1.44, style: 'vermilion', motion: 'snap', rot: -3 },
  }),
  line('b-12', 'bridge', 114.83, 116.65, 'bairan judaai manne', 'verm', 'center', 72, {
    0: { scale: 1.34, style: 'accent', motion: 'snap' },
    1: { scale: 1.6, style: 'hero', motion: 'zoom', rot: 1.3 },
  }),

  // Final Chorus & Vow (116.65 – 130.65)
  line('o-1', 'outro', 116.65, 118.29, 'Geeta mein gaai kade', 'none', 'left', 81, {
    2: { scale: 1.32, style: 'accent', motion: 'rise' },
  }),
  line('o-2', 'outro', 118.29, 120.05, 'chhaati ke lagaai manne', 'ink', 'right', 82, {
    0: { scale: 1.38, style: 'hero', motion: 'zoom' },
  }),
  line('o-3', 'outro', 120.05, 121.49, 'Jit bhi gaya re', 'none', 'left', 83, {
    0: { scale: 1.28, style: 'accent', motion: 'drift' },
  }),
  line('o-4', 'outro', 121.49, 122.97, 'teri yaad khadi paai manne', 'ink', 'center', 84, {
    1: { scale: 1.46, style: 'hero', motion: 'ink' },
  }),
  line('o-5', 'outro', 122.97, 124.91, 'Aaj taain nibhaaun jo si', 'none', 'right', 85, {
    2: { scale: 1.38, style: 'accent', motion: 'rise' },
  }),
  line('o-6', 'outro', 124.91, 126.43, 'kasam thi khaai manne', 'ink', 'left', 86, {
    0: { scale: 1.44, style: 'hero', motion: 'zoom', rot: -1.4 },
  }),
  line('o-7', 'outro', 126.43, 128.59, 'Zindagi saari ya meri', 'none', 'center', 87, {
    0: { scale: 1.5, style: 'hero', motion: 'drift' },
  }),
  line('o-8', 'outro', 128.59, 130.65, 'tere lekhe laai manne', 'verm', 'center', 88, {
    1: { scale: 1.42, style: 'hero', motion: 'zoom' },
    2: { scale: 1.32, style: 'accent', motion: 'rise' },
  }),

  // Starry Flute Finale (130.65 – 150.543673)
  line(
    'end-0',
    'outro',
    130.65,
    150.543673,
    'Bairan · Banjaare',
    'none',
    'center',
    99,
    {
      0: { scale: 1.55, style: 'hero', motion: 'zoom', rot: -1 },
      1: { scale: 1.0, style: 'whisper', motion: 'drift' },
      2: { scale: 1.3, style: 'accent', motion: 'drift', rot: 1 },
    },
    'Scroll back up or replay anytime'
  ),
];
