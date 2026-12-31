import { clamp, rng } from './syncEngine';

export interface CloudPalette {
  rgb: [number, number, number];
  dotRgb: [number, number, number];
  washAlpha: number;
  dotAlpha: number;
  densityScale?: number;
}

/**
 * Generates a subtle procedural cotton film-grain texture data URL (cached once per session).
 * Matches Bairan's tactile printed-paper aesthetic across all song worlds.
 */
let cachedGrainUri: string | null = null;

export function getFilmGrainUri(seed = 11): string {
  if (cachedGrainUri) return cachedGrainUri;
  if (typeof document === 'undefined') return '';
  const s = 160;
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const c = cv.getContext('2d');
  if (!c) return '';
  const im = c.createImageData(s, s);
  const r = rng(seed);
  for (let i = 0; i < im.data.length; i += 4) {
    const dark = r() < 0.62;
    const v = dark ? 22 : 255;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
    im.data[i + 3] = Math.round(r() * (dark ? 26 : 16));
  }
  c.putImageData(im, 0, 0);
  cachedGrainUri = cv.toDataURL();
  return cachedGrainUri;
}

/**
 * Renders an organic cloud silhouette with soft internal shading + stipple halftone dots.
 * Safe against zero-dimension resize events.
 */
export function drawTintedHalftoneCloud(
  cv: HTMLCanvasElement,
  w: number,
  h: number,
  seed: number,
  palette: CloudPalette
) {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1) return;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  cv.width = Math.max(1, Math.round(w * dpr));
  cv.height = Math.max(1, Math.round(h * dpr));
  cv.style.width = `${w}px`;
  cv.style.height = `${h}px`;
  const c = cv.getContext('2d');
  if (!c) return;
  c.clearRect(0, 0, w, h);
  c.scale(dpr, dpr);

  const r = rng(seed);
  const puffs: Array<[number, number, number]> = [];
  const dScale = palette.densityScale ?? 1;

  const n = 6 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const arch = Math.sin(t * Math.PI);
    puffs.push([
      w * (0.16 + 0.68 * t) + (r() - 0.5) * w * 0.06,
      h * (0.6 - 0.06 * arch + (r() - 0.5) * 0.08),
      h * (0.15 + 0.13 * arch + r() * 0.05) * dScale,
    ]);
  }
  const m = 3 + Math.floor(r() * 3);
  for (let i = 0; i < m; i++) {
    const t = 0.22 + (0.56 * (i + r() * 0.6)) / m;
    puffs.push([
      w * (0.18 + 0.64 * t),
      h * (0.39 - r() * 0.09),
      h * (0.16 + r() * 0.1) * dScale,
    ]);
  }
  for (let i = 0; i < 3; i++) {
    puffs.push([
      w * (0.28 + 0.44 * r()),
      h * (0.71 + r() * 0.05),
      h * (0.1 + r() * 0.05) * dScale,
    ]);
  }

  const ss = (a: number, b: number, x: number) => {
    const v = clamp((x - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
  const dens = (x: number, y: number) => {
    let q = 1;
    for (const p of puffs) {
      const d = Math.hypot(x - p[0], (y - p[1]) * 1.08) / p[2];
      q *= 1 - (1 - ss(0.42, 1.28, d));
    }
    return 1 - q;
  };

  // Soft tonal cloud body wash
  const sc = 8;
  const sw = Math.max(1, Math.ceil(w / sc));
  const sh = Math.max(1, Math.ceil(h / sc));
  const off = document.createElement('canvas');
  off.width = sw;
  off.height = sh;
  const oc = off.getContext('2d');
  if (!oc) return;
  const im = oc.createImageData(sw, sh);
  const [cr, cg, cb] = palette.rgb;
  for (let j = 0; j < sh; j++) {
    for (let i = 0; i < sw; i++) {
      const d = dens((i + 0.5) * sc, (j + 0.5) * sc);
      const k = (j * sw + i) * 4;
      im.data[k] = cr;
      im.data[k + 1] = cg;
      im.data[k + 2] = cb;
      im.data[k + 3] = Math.round(255 * palette.washAlpha * Math.pow(d, 1.45));
    }
  }
  oc.putImageData(im, 0, 0);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(off, 0, 0, sw * sc, sh * sc);

  // Signature Bairan halftone stipple dots
  const cell = clamp(w / 92, 5.2, 9.2);
  const [dr, dg, db] = palette.dotRgb;
  c.fillStyle = `rgba(${dr},${dg},${db},${palette.dotAlpha})`;
  for (let y = cell / 2; y < h; y += cell) {
    for (let x = cell / 2; x < w; x += cell) {
      const d = dens(x, y);
      if (d < 0.06) continue;
      const rad = cell * 0.37 * Math.pow(ss(0.05, 0.78, d), 0.72);
      c.beginPath();
      c.arc(x, y, rad, 0, Math.PI * 2);
      c.fill();
    }
  }
}

export interface StarSeed {
  x: number; // 0..1 normalized
  y: number; // 0..0.85 normalized
  r: number;
  ph: number;
  sp: number;
}

export function makeStarSeeds(seed: number, count: number): StarSeed[] {
  const r = rng(seed);
  return Array.from({ length: count }, () => ({
    x: r(),
    y: r() * 0.84,
    r: 0.65 + r() * 1.85,
    ph: r() * Math.PI * 2,
    sp: 0.65 + r() * 1.9,
  }));
}
