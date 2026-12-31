export const SLUGS: Record<string, string> = {
  'Scory IB': 'scory-ib',
  Celk: 'celk',
  'Blue Scoops': 'blue-scoops',
  'Type + Gradients': 'type-gradients',
  'Games that classmates love': 'games',
  'The Grand Peninsula': 'grand-peninsula',
};

export const PROJECT_TITLES = [
  'Scory IB',
  'Celk',
  'Blue Scoops',
  'Type + Gradients',
  'Games that classmates love',
  'The Grand Peninsula',
] as const;

export const HASH_BY_SECTION: Record<string, string> = {
  top: '',
  about: 'about',
  work: 'work',
  club: 'qdsac',
  act: 'activity',
  rec: 'recognition',
  contact: 'contact',
};

export const SECTION_OF_HASH: Record<string, string> = {
  about: 'about',
  work: 'work',
  qdsac: 'club',
  club: 'club',
  activity: 'act',
  act: 'act',
  recognition: 'rec',
  rec: 'rec',
  contact: 'contact',
};

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const sstep = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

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

export function slugOf(index: number): string {
  const title = PROJECT_TITLES[index];
  return (title && SLUGS[title]) || `project-${index + 1}`;
}

export function parseHash(rawHash: string): { sec: string | null; det?: number } {
  const h = decodeURIComponent(rawHash.replace(/^#/, ''));
  if (!h || h === 'top') return { sec: 'top' };
  const match = h.match(/^work\/(.+)$/);
  if (match) {
    const idx = PROJECT_TITLES.findIndex((_, k) => slugOf(k) === match[1]);
    if (idx >= 0) return { sec: 'work', det: idx };
  }
  return { sec: SECTION_OF_HASH[h] || null };
}

export const HOLD_P = 0.875;
export const S1 = 0.565;
export const SB = 0.659;
export const S2 = 0.78;
export const SA = 0.888;
export const BASEV = 1015;
export const SH = SA + 0.004;

export const KS = [0, S1, SB, S2, SH, 1] as const;
export const KM = [0.78, 1.6, 1.4, 2.2, 1] as const;

export function buildTimelineKV(): number[] {
  const kv = [0];
  for (let i = 0; i < 5; i++) {
    kv.push(kv[i] + (KS[i + 1] - KS[i]) * BASEV * KM[i]);
  }
  return kv;
}

const KV = buildTimelineKV();

export function storyP(s: number): number {
  if (s <= S1) return (s / S1) * HOLD_P;
  if (s <= SA) return HOLD_P;
  return HOLD_P + ((s - SA) / (1 - SA)) * (1 - HOLD_P);
}

export function sOfStoryP(p: number): number {
  if (p <= HOLD_P) return (p / HOLD_P) * S1;
  return SA + ((p - HOLD_P) / (1 - HOLD_P)) * (1 - SA);
}

export function vOfS(s: number): number {
  let i = 0;
  while (i < 4 && s > KS[i + 1]) i++;
  return KV[i] + (s - KS[i]) * BASEV * KM[i];
}

export function sOfV(v: number): number {
  let i = 0;
  while (i < 4 && v > KV[i + 1]) i++;
  return KS[i] + (v - KV[i]) / (BASEV * KM[i]);
}

export function hexToRgb(h: string): [number, number, number] {
  return [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
}

export function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

export function tornPath(
  w: number,
  h: number,
  seed: number,
  inset: number,
  amp: number,
  step: number
): string {
  const r = rng(seed);
  const c = Math.min(inset + amp + 3, Math.min(w, h) * 0.3);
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
  line(c, 0, w - c, 0, 0, 1);
  arc(w - c, c, -Math.PI / 2);
  line(w, c, w, h - c, -1, 0);
  arc(w - c, h - c, 0);
  line(w - c, h, c, h, 0, -1);
  arc(c, h - c, Math.PI / 2);
  line(0, h - c, 0, c, 1, 0);
  arc(c, c, Math.PI);
  const per = 2 * (w + h);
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
