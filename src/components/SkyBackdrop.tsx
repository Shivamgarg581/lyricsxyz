import { useEffect, useRef } from 'react';
import { InterpolatedSky, clamp, rng } from '../engine/syncEngine';

interface SkyBackdropProps {
  progress: number;
  sky: InterpolatedSky;
  isPlaying: boolean;
  audioTime: number;
}

function drawHalftoneCloud(cv: HTMLCanvasElement, w: number, h: number, seed: number) {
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
  const n = 6 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const arch = Math.sin(t * Math.PI);
    puffs.push([
      w * (0.17 + 0.66 * t) + (r() - 0.5) * w * 0.05,
      h * (0.6 - 0.05 * arch + (r() - 0.5) * 0.07),
      h * (0.15 + 0.13 * arch + r() * 0.05),
    ]);
  }
  const m = 3 + Math.floor(r() * 3);
  for (let i = 0; i < m; i++) {
    const t = 0.25 + (0.5 * (i + r() * 0.6)) / m;
    puffs.push([w * (0.2 + 0.6 * t), h * (0.4 - r() * 0.08), h * (0.17 + r() * 0.09)]);
  }
  for (let i = 0; i < 3; i++) {
    puffs.push([w * (0.3 + 0.4 * r()), h * (0.7 + r() * 0.05), h * (0.1 + r() * 0.05)]);
  }
  const ss = (a: number, b: number, x: number) => {
    const v = clamp((x - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
  const dens = (x: number, y: number) => {
    let q = 1;
    for (const p of puffs) {
      const d = Math.hypot(x - p[0], (y - p[1]) * 1.08) / p[2];
      q *= 1 - (1 - ss(0.45, 1.25, d));
    }
    return 1 - q;
  };
  const sc = 8;
  const sw = Math.max(1, Math.ceil(w / sc));
  const sh = Math.max(1, Math.ceil(h / sc));
  const o = document.createElement('canvas');
  o.width = sw;
  o.height = sh;
  const oc = o.getContext('2d');
  if (!oc) return;
  const im = oc.createImageData(sw, sh);
  for (let j = 0; j < sh; j++) {
    for (let i = 0; i < sw; i++) {
      const d = dens((i + 0.5) * sc, (j + 0.5) * sc);
      const k = (j * sw + i) * 4;
      im.data[k] = 255;
      im.data[k + 1] = 255;
      im.data[k + 2] = 255;
      im.data[k + 3] = 255 * 0.72 * Math.pow(d, 1.5);
    }
  }
  oc.putImageData(im, 0, 0);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(o, 0, 0, sw * sc, sh * sc);
  const cell = clamp(w / 95, 5, 9);
  c.fillStyle = 'rgba(255,255,255,0.78)';
  for (let y = cell / 2; y < h; y += cell) {
    for (let x = cell / 2; x < w; x += cell) {
      const d = dens(x, y);
      if (d < 0.06) continue;
      const rad = cell * 0.38 * Math.pow(ss(0.04, 0.75, d), 0.7);
      c.beginPath();
      c.arc(x, y, rad, 0, Math.PI * 2);
      c.fill();
    }
  }
}

export function SkyBackdrop({ progress, sky, isPlaying, audioTime }: SkyBackdropProps) {
  const c0Ref = useRef<HTMLCanvasElement | null>(null);
  const c1Ref = useRef<HTMLCanvasElement | null>(null);
  const c2Ref = useRef<HTMLCanvasElement | null>(null);
  const starRef = useRef<HTMLCanvasElement | null>(null);
  const grainRef = useRef<HTMLDivElement | null>(null);
  const starsDataRef = useRef<Array<{ x: number; y: number; r: number; ph: number; sp: number }>>([]);
  const sizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });

  // One-time film grain texture matching pyhe.me
  useEffect(() => {
    const el = grainRef.current;
    if (!el) return;
    const s = 160;
    const cv = document.createElement('canvas');
    cv.width = cv.height = s;
    const c = cv.getContext('2d');
    if (!c) return;
    const im = c.createImageData(s, s);
    const r = rng(11);
    for (let i = 0; i < im.data.length; i += 4) {
      const d = r() < 0.62;
      const v = d ? 20 : 255;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
      im.data[i + 3] = Math.round(r() * (d ? 24 : 14));
    }
    c.putImageData(im, 0, 0);
    el.style.backgroundImage = `url(${cv.toDataURL()})`;
  }, []);

  // Build clouds and starfield on resize (0x0 safe)
  useEffect(() => {
    const rebuild = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w < 1 || h < 1) return;
      sizeRef.current = { w, h };
      const cw0 = Math.max(w, h * 0.9);
      const specs: Array<[HTMLCanvasElement | null, number, number]> = [
        [c0Ref.current, Math.round(cw0 * 0.46), 3],
        [c1Ref.current, Math.round(cw0 * 0.4), 8],
        [c2Ref.current, Math.round(cw0 * 0.56), 5],
      ];
      for (const [cv, cw, seed] of specs) {
        if (cv) drawHalftoneCloud(cv, cw, Math.round(cw * 0.62), seed);
      }

      const scv = starRef.current;
      if (scv) {
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        scv.width = Math.max(1, Math.round(w * dpr));
        scv.height = Math.max(1, Math.round(h * dpr));
        scv.style.width = `${w}px`;
        scv.style.height = `${h}px`;
      }

      const r = rng(707);
      const list: Array<{ x: number; y: number; r: number; ph: number; sp: number }> = [];
      for (let i = 0; i < 84; i++) {
        list.push({
          x: r() * w,
          y: r() * h * 0.85,
          r: 0.7 + r() * 1.9,
          ph: r() * Math.PI * 2,
          sp: 0.6 + r() * 1.8,
        });
      }
      starsDataRef.current = list;
    };
    rebuild();
    window.addEventListener('resize', rebuild);
    return () => window.removeEventListener('resize', rebuild);
  }, []);

  // Draw twinkling stars & subtle six-dot poetic constellation
  useEffect(() => {
    const scv = starRef.current;
    if (!scv) return;
    const { w, h } = sizeRef.current;
    if (w < 1 || h < 1) return;
    const c = scv.getContext('2d');
    if (!c) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);

    // Stars from sunset through starry night
    if (sky.star > 0.01) {
      for (const st of starsDataRef.current) {
        const twinkle = 0.52 + 0.48 * Math.sin(audioTime * st.sp + st.ph);
        const alpha = sky.star * twinkle * 0.86;
        c.fillStyle = `rgba(255,246,224,${alpha.toFixed(3)})`;
        c.beginPath();
        c.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Six signature dots floating gently with the song's arc (inspired by pyhe.me)
    const dotRgb = sky.isDark ? '246,241,228' : '22,22,29';
    const dotAlpha = isPlaying ? 0.42 : 0.28;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < 6; i++) {
      const ang = progress * Math.PI * 3.4 + (i * Math.PI) / 3;
      const rx = w * (0.28 + 0.1 * Math.sin(progress * Math.PI * 2 + i));
      const ry = h * (0.2 + 0.08 * Math.cos(progress * Math.PI * 1.6 + i * 1.3));
      const cx = w * 0.5 + Math.cos(ang) * rx;
      const cy = h * 0.48 + Math.sin(ang * 0.85) * ry;
      const rad = 3.2 + 2.2 * (0.5 + 0.5 * Math.sin(audioTime * 2.2 + i * 1.1));
      pts.push([cx, cy]);
      c.fillStyle = `rgba(${dotRgb},${dotAlpha})`;
      c.beginPath();
      c.arc(cx, cy, rad, 0, Math.PI * 2);
      c.fill();
    }
    // Delicate constellation thread connecting the six dots at dusk/night
    if (sky.star > 0.15) {
      c.strokeStyle = `rgba(${dotRgb},${(sky.star * 0.16).toFixed(3)})`;
      c.lineWidth = 1;
      c.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
      c.stroke();
    }
  }, [audioTime, isPlaying, progress, sky.isDark, sky.star]);

  const cloudOpacity = Math.max(0.18, 1 - sky.star * 0.72);
  const drift0 = ((progress * -220 + audioTime * -6) % 420) - 40;
  const drift1 = ((progress * -140 + audioTime * -4) % 360) + 60;
  const drift2 = ((progress * -310 + audioTime * -9) % 480) - 120;

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden select-none"
      style={{ background: sky.gradient, zIndex: 0 }}
      aria-hidden="true"
    >
      {/* Horizon golden glow */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: sky.glow,
          background:
            'radial-gradient(ellipse 85% 60% at 50% 102%, rgba(255,196,126,0.82), rgba(255,146,110,0.34) 44%, rgba(255,140,120,0) 76%)',
        }}
      />

      {/* Halftone drifting clouds */}
      <canvas
        ref={c0Ref}
        className="absolute top-[16%] left-[-8%] will-change-transform"
        style={{
          opacity: cloudOpacity * 0.92,
          transform: `translate3d(${drift0}px, ${-progress * 45}px, 0)`,
        }}
      />
      <canvas
        ref={c1Ref}
        className="absolute top-[3%] right-[-10%] will-change-transform"
        style={{
          opacity: cloudOpacity * 0.85,
          transform: `translate3d(${drift1}px, ${-progress * 30}px, 0)`,
        }}
      />
      <canvas
        ref={c2Ref}
        className="absolute bottom-[-8%] left-[18%] will-change-transform"
        style={{
          opacity: cloudOpacity * 0.78,
          transform: `translate3d(${drift2}px, ${-progress * 60}px, 0)`,
        }}
      />

      {/* Subtle night tint wash */}
      <div
        className="absolute inset-0"
        style={{ background: '#0a0c28', opacity: sky.tint }}
      />

      {/* Twinkling starfield & six drifting poetic dots */}
      <canvas ref={starRef} className="absolute inset-0" />

      {/* Cotton film grain overlay */}
      <div ref={grainRef} className="absolute inset-0 opacity-90" />
    </div>
  );
}
