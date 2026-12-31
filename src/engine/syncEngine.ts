export type WordMotion = 'rise' | 'drift' | 'snap' | 'swing' | 'zoom' | 'ink';
export type WordStyle = 'hero' | 'accent' | 'normal' | 'whisper' | 'vermilion';
export type SectionId =
  | 'intro'
  | 'verse1'
  | 'chorus1'
  | 'interlude1'
  | 'verse2'
  | 'chorus2'
  | 'interlude2'
  | 'bridge'
  | 'outro';

export interface WordCue {
  text: string;
  syllables: string[];
  start: number;
  end: number;
  /** Relative offset in viewport % / px space for bespoke placement */
  dx: number;
  dy: number;
  /** Relative font size multiplier */
  scale: number;
  /** Resting rotation in degrees */
  rot: number;
  motion: WordMotion;
  style: WordStyle;
}

export interface LyricLine {
  id: string;
  section: SectionId;
  start: number;
  end: number;
  paper: 'none' | 'paper' | 'verm' | 'lilac' | 'ink' | 'grid';
  align: 'left' | 'center' | 'right';
  note?: string;
  words: WordCue[];
}

export interface SongSection {
  id: SectionId;
  label: string;
  start: number;
  end: number;
  mood: string;
}

export interface SkyStop {
  p: number;
  stops: [string, string, string, string];
  ink: string;
  star: number;
  glow: number;
  tint: number;
}

export const clamp = (v: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, v));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

export const easeInOutCubic = (t: number): number => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const sstep = (a: number, b: number, x: number): number => {
  if (b === a) return x >= b ? 1 : 0;
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export function timeToProgress(time: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return clamp(time / duration, 0, 1);
}

export function progressToTime(progress: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return clamp(progress, 0, 1) * duration;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export type SongScript = 'latin' | 'devanagari' | 'malayalam';
export type SongCardStyle =
  | 'torn'
  | 'minimal'
  | 'parchment'
  | 'glass-rain'
  | 'ghazal'
  | 'kasavu';

export interface SongNavChapter {
  id: SectionId;
  label: string;
  start: number;
}

export interface SongThemeConfig {
  id: string;
  script: SongScript;
  scriptLabel: string;
  fontFamily: string;
  accent: string;
  accentSoft: string;
  accentOnDark: string;
  cardStyle: SongCardStyle;
  backdropMode:
    | 'halftone-sky'
    | 'midnight-rain'
    | 'rose-dusk'
    | 'monsoon-slate'
    | 'mehfil-amber'
    | 'kasavu-emerald';
  motionPreset: 'kinetic' | 'velvet' | 'waltz' | 'storm' | 'letterpress' | 'rhythmic';
  motionScale: number;
  tiltScale: number;
  swatch: [string, string, string];
  tagline: string;
}

export interface SongConfig {
  id: string;
  title: string;
  artist: string;
  subtitle: string;
  audioSrc?: string;
  srtSrc?: string;
  duration: number;
  theme: SongThemeConfig;
  skyKeyframes: SkyStop[];
  sections: SongSection[];
  navChapters: SongNavChapter[];
  lines: LyricLine[];
}

/** Natural syllable splitter for romanized Hinglish words */
export function splitSyllables(word: string): string[] {
  const clean = word.trim();
  if (!clean) return [];
  if (clean.length <= 3) return [clean];
  // Split around vowel clusters while keeping digraphs intact
  const parts = clean.match(
    /[^aeiouAEIOU]*[aeiouAEIOU]+(?:[^aeiouAEIOU](?![aeiouAEIOU]))?|[^aeiouAEIOU]+/g
  );
  if (!parts || parts.length <= 1) return [clean];
  // Merge trailing lone punctuation or single consonant back cleanly
  const out: string[] = [];
  for (const part of parts) {
    if (out.length > 0 && /^[^a-zA-Z]+$/.test(part)) {
      out[out.length - 1] += part;
    } else if (out.length > 0 && part.length === 1 && !/[aeiouAEIOU]/.test(part)) {
      out[out.length - 1] += part;
    } else {
      out.push(part);
    }
  }
  return out;
}

/**
 * Script-safe highlight unit splitter:
 * - Latin/Hinglish: splits into natural phonetic syllables
 * - Devanagari/Malayalam: keeps the full word intact so ligatures & matras never detach
 */
export function splitWordUnits(word: string, script: SongScript = 'latin'): string[] {
  const clean = word.trim();
  if (!clean) return [];
  if (script !== 'latin') return [clean];
  return splitSyllables(clean);
}

export function syllableWeight(word: string, script: SongScript = 'latin'): number {
  if (script !== 'latin') {
    return Math.max(1.2, word.trim().length * 0.42);
  }
  const syls = splitSyllables(word);
  return Math.max(1, syls.length * 0.8 + word.length * 0.14);
}

export function computeSyllableFill(
  word: Pick<WordCue, 'start' | 'end' | 'syllables'>,
  time: number
): number[] {
  const count = Math.max(1, word.syllables.length);
  const span = Math.max(0.05, word.end - word.start);
  const totalP = clamp((time - word.start) / span, 0, 1);
  return word.syllables.map((_, i) => {
    const a = i / count;
    const b = (i + 1) / count;
    return clamp((totalP - a) / (b - a), 0, 1);
  });
}

export function findActiveLine(
  lines: LyricLine[],
  time: number
): { index: number; line: LyricLine | null; localProgress: number } {
  if (!lines.length) return { index: -1, line: null, localProgress: 0 };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (time >= l.start && time < l.end) {
      return {
        index: i,
        line: l,
        localProgress: clamp((time - l.start) / Math.max(0.01, l.end - l.start), 0, 1),
      };
    }
  }
  // If between lines or past end, hold nearest previous line softly
  if (time < lines[0].start) return { index: 0, line: lines[0], localProgress: 0 };
  const lastIdx = lines.length - 1;
  return { index: lastIdx, line: lines[lastIdx], localProgress: 1 };
}

export function findActiveSection(sections: SongSection[], time: number): SongSection | null {
  if (!sections.length) return null;
  for (const s of sections) {
    if (time >= s.start && time < s.end) return s;
  }
  return time < sections[0].start ? sections[0] : sections[sections.length - 1];
}

export function findActiveWord(
  line: LyricLine | null,
  time: number
): { index: number; word: WordCue | null; progress: number } {
  if (!line || !line.words.length) return { index: -1, word: null, progress: 0 };
  for (let i = 0; i < line.words.length; i++) {
    const w = line.words[i];
    if (time >= w.start && time < w.end) {
      return {
        index: i,
        word: w,
        progress: clamp((time - w.start) / Math.max(0.01, w.end - w.start), 0, 1),
      };
    }
  }
  if (time < line.words[0].start) return { index: -1, word: null, progress: 0 };
  return { index: line.words.length - 1, word: line.words[line.words.length - 1], progress: 1 };
}

export function hexToRgb(h: string): [number, number, number] {
  return [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
}

export function mixRgb(a: string, b: string, t: number): [number, number, number] {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  return [
    Math.round(lerp(ra[0], rb[0], t)),
    Math.round(lerp(ra[1], rb[1], t)),
    Math.round(lerp(ra[2], rb[2], t)),
  ];
}

export function rgbCss(rgb: [number, number, number]): string {
  return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
}

export interface InterpolatedSky {
  gradient: string;
  topRgb: [number, number, number];
  ink: string;
  inkRgb: [number, number, number];
  star: number;
  glow: number;
  tint: number;
  isDark: boolean;
}

export function interpolateSky(keyframes: SkyStop[], progress: number): InterpolatedSky {
  const p = clamp(progress, 0, 1);
  let i = 1;
  while (i < keyframes.length - 1 && keyframes[i].p < p) i++;
  const A = keyframes[i - 1];
  const B = keyframes[i];
  const t = B.p === A.p ? 0 : easeInOutCubic((p - A.p) / (B.p - A.p));
  const topRgb = mixRgb(A.stops[0], B.stops[0], t);
  const c0 = rgbCss(topRgb);
  const c1 = rgbCss(mixRgb(A.stops[1], B.stops[1], t));
  const c2 = rgbCss(mixRgb(A.stops[2], B.stops[2], t));
  const c3 = rgbCss(mixRgb(A.stops[3], B.stops[3], t));
  const inkRgb = mixRgb(A.ink, B.ink, t);
  const star = lerp(A.star, B.star, t);
  const glow = lerp(A.glow, B.glow, t);
  const tint = lerp(A.tint, B.tint, t);
  const lum = (inkRgb[0] * 0.299 + inkRgb[1] * 0.587 + inkRgb[2] * 0.114) / 255;
  return {
    gradient: `linear-gradient(180deg,${c0} 0%,${c1} 36%,${c2} 74%,${c3} 100%)`,
    topRgb,
    ink: rgbCss(inkRgb),
    inkRgb,
    star,
    glow,
    tint,
    isDark: lum > 0.55,
  };
}

export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function tornPath(
  w: number,
  h: number,
  seed: number,
  inset: number,
  amp: number,
  step: number
): string {
  const safeW = Math.max(20, w);
  const safeH = Math.max(20, h);
  const r = rng(seed);
  const c = Math.min(inset + amp + 3, Math.min(safeW, safeH) * 0.28);
  const base: Array<[number, number, number, number]> = [];
  const line = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(2, Math.round(len / step));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      base.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, nx, ny]);
    }
  };
  const arc = (cx: number, cy: number, a0: number) => {
    const n = Math.max(3, Math.round((c * 1.57) / step));
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * (Math.PI / 2);
      base.push([cx + Math.cos(a) * c, cy + Math.sin(a) * c, -Math.cos(a), -Math.sin(a)]);
    }
  };
  line(c, 0, safeW - c, 0, 0, 1);
  arc(safeW - c, c, -Math.PI / 2);
  line(safeW, c, safeW, safeH - c, -1, 0);
  arc(safeW - c, safeH - c, 0);
  line(safeW - c, safeH, c, safeH, 0, -1);
  arc(c, safeH - c, Math.PI / 2);
  line(0, safeH - c, 0, c, 1, 0);
  arc(c, c, Math.PI);
  const per = 2 * (safeW + safeH);
  const waves: Array<[number, number, number]> = [
    [260, 0.42],
    [110, 0.3],
    [44, 0.18],
    [19, 0.1],
  ].map(([l, a]) => [Math.max(1, Math.round(per / l)), a, r() * 6.283]);
  const N = base.length;
  const pts = base.map((p, i) => {
    const t = i / N;
    let v = 0;
    for (const [f, a, ph] of waves) v += a * Math.sin(6.283 * f * t + ph);
    const off = inset + amp * Math.pow(clamp(v * 0.5 + 0.5, 0, 1), 1.25) + r() * amp * 0.07;
    return [p[0] + p[2] * off, p[1] + p[3] * off];
  });
  return 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
}

export type LineEntryDir =
  | 'left'
  | 'right'
  | 'diag-left'
  | 'diag-right'
  | 'up'
  | 'down'
  | 'swing'
  | 'zoom';

export const LINE_ENTRY_DIRS: LineEntryDir[] = [
  'left',
  'right',
  'diag-left',
  'diag-right',
  'up',
  'swing',
  'right',
  'zoom',
  'left',
  'down',
];

export function pickEntryDir(index: number): LineEntryDir {
  return LINE_ENTRY_DIRS[Math.abs(index) % LINE_ENTRY_DIRS.length];
}

export interface LineMotionPose {
  tx: number;
  ty: number;
  rot: number;
  scale: number;
  opacity: number;
  isFocus: boolean;
}

/**
 * Computes smooth directional entrance/exit transform from relative distance to viewport focus.
 * rel < 0  => line is approaching from below the focus band
 * rel == 0 => line is dead-center in focus (sung right now)
 * rel > 0  => line has passed above the focus band
 */
export function computeLineMotion(
  rel: number,
  dir: LineEntryDir,
  baseTilt = 0
): LineMotionPose {
  const clamped = clamp(rel, -1.6, 1.6);
  const absR = Math.abs(clamped);
  const focus = clamp(1 - absR / 0.95, 0, 1);
  // Smooth ease towards resting center
  const off = clamped < 0 ? -Math.pow(-clamped, 1.2) : Math.pow(clamped, 1.2);
  const mag = Math.min(1.35, Math.abs(off));
  const sign = clamped < 0 ? 1 : -1; // entering vs exiting reversal

  let tx = 0;
  let ty = 0;
  let rot = baseTilt;
  let scale = lerp(0.84, 1.0, Math.pow(focus, 0.8));

  switch (dir) {
    case 'left':
      tx = -170 * mag * sign;
      rot += -6.5 * mag * sign;
      break;
    case 'right':
      tx = 170 * mag * sign;
      rot += 6.5 * mag * sign;
      break;
    case 'diag-left':
      tx = -140 * mag * sign;
      ty = 54 * mag * sign;
      rot += -8.5 * mag * sign;
      break;
    case 'diag-right':
      tx = 140 * mag * sign;
      ty = 54 * mag * sign;
      rot += 8.5 * mag * sign;
      break;
    case 'up':
      ty = 72 * mag * sign;
      scale = lerp(0.82, 1.02, focus);
      rot += (baseTilt >= 0 ? 3 : -3) * mag;
      break;
    case 'down':
      ty = -56 * mag * sign;
      rot += -4.5 * mag * sign;
      break;
    case 'swing':
      tx = 80 * mag * sign;
      rot += 11 * mag * sign;
      scale = lerp(0.86, 1.0, focus);
      break;
    case 'zoom':
      scale = clamped < 0 ? lerp(0.68, 1.03, focus) : lerp(0.88, 1.03, focus);
      ty = -18 * mag * sign;
      break;
  }

  // Keep nearby lines clearly visible on screen for the multi-line scrolling flow
  const opacity = clamp(1.18 - absR * 0.44, 0.24, 1);

  return {
    tx,
    ty,
    rot,
    scale,
    opacity,
    isFocus: absR < 0.28,
  };
}

export interface AnchorPoint {
  time: number;
  y: number;
}

/** Piecewise-linear interpolation mapping audio timestamp -> exact target scrollY */
export function mapTimeToScrollY(anchors: AnchorPoint[], time: number): number {
  if (!anchors.length) return 0;
  if (time <= anchors[0].time) return anchors[0].y;
  const last = anchors[anchors.length - 1];
  if (time >= last.time) return last.y;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = Math.max(0.001, b.time - a.time);
      return lerp(a.y, b.y, (time - a.time) / span);
    }
  }
  return last.y;
}

/** Exact inverse mapping scrollY -> audio timestamp */
export function mapScrollYToTime(anchors: AnchorPoint[], scrollY: number): number {
  if (!anchors.length) return 0;
  if (scrollY <= anchors[0].y) return anchors[0].time;
  const last = anchors[anchors.length - 1];
  if (scrollY >= last.y) return last.time;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (scrollY >= a.y && scrollY <= b.y) {
      const span = Math.max(0.001, b.y - a.y);
      return lerp(a.time, b.time, (scrollY - a.y) / span);
    }
  }
  return last.time;
}

