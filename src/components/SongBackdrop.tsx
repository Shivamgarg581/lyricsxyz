import { useEffect, useMemo, useRef } from 'react';
import { getFilmGrainUri, makeStarSeeds } from '../engine/backdropCanvas';
import { InterpolatedSky, SongThemeConfig, clamp, rng } from '../engine/syncEngine';
import { SkyBackdrop } from './SkyBackdrop';

interface SongBackdropProps {
  theme: SongThemeConfig;
  progress: number;
  sky: InterpolatedSky;
  isPlaying: boolean;
  audioTime: number;
}

interface ParticleSpec {
  left: number;
  top: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
}

function makeParticles(seed: number, count: number): ParticleSpec[] {
  const r = rng(seed);
  return Array.from({ length: count }, () => ({
    left: r() * 102 - 1,
    top: r() * 100,
    size: 0.7 + r() * 1.15,
    duration: 4.5 + r() * 6.5,
    delay: -r() * 10,
    opacity: 0.28 + r() * 0.56,
  }));
}

interface HandParticle {
  x: number;
  y: number;
  r: number;
  phase: number;
  jitter: number;
}

function makeHandParticles(seed: number, side: -1 | 1): HandParticle[] {
  const r = rng(seed);
  const pts: HandParticle[] = [];

  // Wrist & forearm stream tapering from outer edge
  for (let i = 0; i < 115; i++) {
    const t = r();
    const spread = 14 + (1 - t) * 46;
    const x = side * (16 + t * 230) * -1; // tip near center, base outer
    const y = (r() - 0.5) * spread + (1 - t) * 26 * -side;
    pts.push({ x, y, r: 0.8 + r() * 2.1, phase: r() * Math.PI * 2, jitter: 2 + r() * 8 });
  }

  // Palm mass
  for (let i = 0; i < 90; i++) {
    const ang = r() * Math.PI * 2;
    const rad = Math.sqrt(r()) * 32;
    pts.push({
      x: side * -44 + Math.cos(ang) * rad * 1.15,
      y: Math.sin(ang) * rad * 0.72,
      r: 1.0 + r() * 2.2,
      phase: r() * Math.PI * 2,
      jitter: 1.2 + r() * 4.5,
    });
  }

  // 5 graceful reaching fingers pointing toward center
  const fingers = [
    { ang: -0.44, len: 50 },
    { ang: -0.18, len: 64 },
    { ang: 0.02, len: 68 },
    { ang: 0.22, len: 58 },
    { ang: 0.48, len: 42 },
  ];
  for (const f of fingers) {
    for (let j = 0; j < 20; j++) {
      const t = j / 19;
      const fx = side * (-22 + t * Math.cos(f.ang) * f.len);
      const fy = Math.sin(f.ang) * f.len * t + Math.sin(t * Math.PI) * -3;
      pts.push({
        x: fx + (r() - 0.5) * (6 - t * 3),
        y: fy + (r() - 0.5) * (6 - t * 3),
        r: 0.9 + (1 - t * 0.45) * 1.5,
        phase: r() * Math.PI * 2,
        jitter: 0.8 + r() * 2.2,
      });
    }
  }

  return pts;
}

/** World 2: Cosmic Dual-Energy Void (inspired by the-illusion-of-separateness.netlify.app) */
function SeparatenessBackdrop({
  progress,
  sky,
  audioTime,
  grainUri,
}: {
  progress: number;
  sky: InterpolatedSky;
  audioTime: number;
  grainUri: string;
}) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const stars = useMemo(() => makeStarSeeds(1301, 130), []);
  const leftHand = useMemo(() => makeHandParticles(4101, -1), []);
  const rightHand = useMemo(() => makeHandParticles(4202, 1), []);

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w < 1 || h < 1) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const pw = Math.max(1, Math.round(w * dpr));
    const ph = Math.max(1, Math.round(h * dpr));
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw;
      cv.height = ph;
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
    }
    const c = cv.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);

    // Deep space stars
    for (const st of stars) {
      const tw = 0.42 + 0.58 * Math.sin(audioTime * st.sp + st.ph);
      c.fillStyle = `rgba(220,242,255,${(tw * 0.72).toFixed(3)})`;
      c.beginPath();
      c.arc(st.x * w, st.y * h, st.r * 0.9, 0, Math.PI * 2);
      c.fill();
    }

    const scale = clamp(Math.min(w / 1080, h / 720), 0.55, 1.15);
    const approach = Math.sin(clamp(progress * 1.12, 0, 1) * Math.PI * 0.5);
    const gap = (1 - approach) * Math.min(w * 0.28, 250) + Math.min(w * 0.055, 48);
    const cy = h * 0.5 + Math.sin(audioTime * 0.55) * 10;

    // Opposing nebula ambient glows (electric ice cyan left, solar amber gold right)
    const lx = w * 0.5 - gap - 68 * scale;
    const rx = w * 0.5 + gap + 68 * scale;

    const gL = c.createRadialGradient(lx - 80 * scale, cy, 10, lx - 60 * scale, cy, 340 * scale);
    gL.addColorStop(0, 'rgba(98,218,255,0.34)');
    gL.addColorStop(0.45, 'rgba(42,130,204,0.12)');
    gL.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gL;
    c.fillRect(0, 0, w, h);

    const gR = c.createRadialGradient(rx + 80 * scale, cy, 10, rx + 60 * scale, cy, 340 * scale);
    gR.addColorStop(0, 'rgba(255,180,72,0.34)');
    gR.addColorStop(0.45, 'rgba(196,94,36,0.12)');
    gR.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gR;
    c.fillRect(0, 0, w, h);

    // Draw left (cyan) and right (gold) reaching particle silhouettes
    c.globalCompositeOperation = 'lighter';
    for (const p of leftHand) {
      const px = w * 0.5 - gap + p.x * scale + Math.sin(audioTime * 1.1 + p.phase) * p.jitter * 0.35;
      const py = cy + p.y * scale + Math.cos(audioTime * 0.9 + p.phase) * p.jitter * 0.35;
      const a = 0.16 + 0.24 * (0.5 + 0.5 * Math.sin(audioTime * 1.6 + p.phase));
      c.fillStyle = `rgba(116,226,255,${a.toFixed(3)})`;
      c.beginPath();
      c.arc(px, py, p.r * scale, 0, Math.PI * 2);
      c.fill();
    }
    for (const p of rightHand) {
      const px = w * 0.5 + gap + p.x * scale + Math.sin(audioTime * 1.05 + p.phase) * p.jitter * 0.35;
      const py = cy + p.y * scale + Math.cos(audioTime * 0.85 + p.phase) * p.jitter * 0.35;
      const a = 0.16 + 0.24 * (0.5 + 0.5 * Math.sin(audioTime * 1.55 + p.phase));
      c.fillStyle = `rgba(255,196,92,${a.toFixed(3)})`;
      c.beginPath();
      c.arc(px, py, p.r * scale, 0, Math.PI * 2);
      c.fill();
    }

    // Bridge sparks dancing between the fingertips as progress grows
    const bridgeCount = Math.round(14 + progress * 24);
    for (let i = 0; i < bridgeCount; i++) {
      const t = (i + (audioTime * 0.14) % 1) / bridgeCount;
      const bx = w * 0.5 - gap * 0.55 + t * gap * 1.1;
      const by = cy + Math.sin(t * Math.PI * 2 + audioTime * 1.8 + i) * 14 * (1 - approach * 0.5);
      const rMix = Math.round(116 + (255 - 116) * t);
      const gMix = Math.round(226 + (196 - 226) * t);
      const bMix = Math.round(255 + (92 - 255) * t);
      c.fillStyle = `rgba(${rMix},${gMix},${bMix},${(0.28 + approach * 0.45).toFixed(3)})`;
      c.beginPath();
      c.arc(bx, by, 1.2 + Math.sin(t * Math.PI) * 1.8, 0, Math.PI * 2);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  }, [audioTime, leftHand, progress, rightHand, stars]);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden select-none"
      style={{ background: sky.gradient, zIndex: 0 }}
      aria-hidden="true"
    >
      {/* Swirling dual-energy nebula clouds reacting to scroll progression */}
      <div
        className="absolute -left-[12%] top-[18%] w-[52vw] h-[52vw] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(72,188,242,0.28) 0%, rgba(28,88,142,0.12) 45%, transparent 72%)',
          transform: `translate3d(${(progress * 90).toFixed(1)}px, ${(progress * -40).toFixed(1)}px, 0)`,
        }}
      />
      <div
        className="absolute -right-[12%] bottom-[12%] w-[52vw] h-[52vw] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(255,168,72,0.28) 0%, rgba(164,74,34,0.12) 45%, transparent 72%)',
          transform: `translate3d(${(-progress * 90).toFixed(1)}px, ${(progress * -35).toFixed(1)}px, 0)`,
        }}
      />

      {/* Luminous particle hands + starfield canvas */}
      <canvas ref={cvRef} className="absolute inset-0" />

      {/* Minimalist cosmic horizon & corner framing ticks */}
      <div className="absolute left-0 right-0 top-1/2 h-px bg-white/[0.06]" />
      <span className="absolute top-16 left-5 w-4 h-4 border-l border-t border-white/25" />
      <span className="absolute top-16 right-5 w-4 h-4 border-r border-t border-white/25" />
      <span className="absolute bottom-24 left-5 w-4 h-4 border-l border-b border-white/25" />
      <span className="absolute bottom-24 right-5 w-4 h-4 border-r border-b border-white/25" />

      {/* Rising solar star orb drifting into focus toward finale */}
      <div
        className="absolute right-[14%] top-[14%] w-16 h-16 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(255,246,214,0.92) 0%, rgba(255,180,76,0.4) 38%, transparent 72%)',
          opacity: 0.45 + progress * 0.45,
          transform: `scale(${(0.8 + progress * 0.65).toFixed(2)})`,
        }}
      />

      {grainUri && (
        <div
          className="absolute inset-0 opacity-65"
          style={{ backgroundImage: `url(${grainUri})` }}
        />
      )}
    </div>
  );
}

/** World 3: Bold Pop Color-Block Runway (inspired by jammie.ai) */
function JammieRunwayBackdrop({
  progress,
  sky,
  grainUri,
}: {
  progress: number;
  sky: InterpolatedSky;
  grainUri: string;
}) {
  const tileDrift = (progress * -180) % 180;
  const runwayScroll = (progress * 1400) % 120;
  const rulerTicks = useMemo(() => Array.from({ length: 18 }, (_, i) => i), []);
  const tileCoords = [
    { left: '-4%', top: '8%', w: '24vw', h: '28vh', rot: -6 },
    { left: '22%', top: '4%', w: '20vw', h: '24vh', rot: -3 },
    { right: '18%', top: '6%', w: '22vw', h: '26vh', rot: 4 },
    { right: '-5%', top: '12%', w: '23vw', h: '30vh', rot: 7 },
    { left: '8%', top: '42%', w: '19vw', h: '24vh', rot: -4 },
    { right: '6%', top: '40%', w: '21vw', h: '25vh', rot: 5 },
  ];

  const inkRgb = sky.isDark ? '255,244,226' : '24,18,20';

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden select-none"
      style={{ background: sky.gradient, zIndex: 0 }}
      aria-hidden="true"
    >
      {/* Tilted rounded pop-poster background blocks drifting with scroll */}
      {tileCoords.map((t, idx) => (
        <div
          key={idx}
          className="absolute rounded-3xl will-change-transform"
          style={{
            left: t.left,
            right: t.right,
            top: t.top,
            width: t.w,
            height: t.h,
            backgroundColor: `rgba(${inkRgb}, ${sky.isDark ? '0.075' : '0.065'})`,
            transform: `translate3d(${(idx % 2 === 0 ? tileDrift * 0.25 : -tileDrift * 0.25).toFixed(1)}px, ${(progress * (idx % 2 === 0 ? -90 : -55)).toFixed(1)}px, 0) rotate(${t.rot}deg)`,
          }}
        />
      ))}

      {/* Bold 3D perspective scrolling runway highway deck */}
      <div
        className="absolute left-0 right-0 bottom-0 h-[56vh] overflow-hidden"
        style={{ perspective: '420px' }}
      >
        <div
          className="relative mx-auto w-[140%] -ml-[20%] h-[200%] origin-top"
          style={{
            transform: 'rotateX(62deg)',
            backgroundImage: `
              linear-gradient(to bottom, rgba(${inkRgb}, 0.2) 1px, transparent 1px),
              linear-gradient(to right, rgba(${inkRgb}, 0.14) 1px, transparent 1px)
            `,
            backgroundSize: '120px 120px',
            backgroundPosition: `center ${runwayScroll.toFixed(1)}px`,
            maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 28%, rgba(0,0,0,0.95) 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 28%, rgba(0,0,0,0.95) 100%)',
          }}
        />
        {/* Dashed center track spine */}
        <div
          className="absolute left-1/2 top-0 bottom-0 w-1 -translate-x-1/2"
          style={{
            backgroundImage: `repeating-linear-gradient(to bottom, rgba(${inkRgb}, 0.36) 0 18px, transparent 18px 38px)`,
            backgroundPositionY: `${runwayScroll.toFixed(1)}px`,
          }}
        />
      </div>

      {/* Left & right scrolling ruler elevation ticks (signature jammie.ai runway chrome) */}
      <div className="hidden sm:flex fixed left-3 top-24 bottom-24 flex-col justify-between items-start opacity-45">
        {rulerTicks.map((i) => (
          <span
            key={i}
            className="block h-px"
            style={{
              width: i % 3 === 0 ? 14 : 7,
              backgroundColor: `rgb(${inkRgb})`,
            }}
          />
        ))}
      </div>
      <div className="hidden sm:flex fixed right-3 top-24 bottom-24 flex-col justify-between items-end opacity-45">
        {rulerTicks.map((i) => (
          <span
            key={i}
            className="block h-px"
            style={{
              width: i % 3 === 0 ? 14 : 7,
              backgroundColor: `rgb(${inkRgb})`,
            }}
          />
        ))}
      </div>

      {/* Subtle cream arch sweeping gently at the bottom horizon */}
      <div
        className="absolute left-1/2 -bottom-[18vh] -translate-x-1/2 w-[135vw] h-[30vh] rounded-[100%]"
        style={{
          backgroundColor: `rgba(${inkRgb}, 0.12)`,
        }}
      />

      {grainUri && (
        <div
          className="absolute inset-0 opacity-45"
          style={{ backgroundImage: `url(${grainUri})` }}
        />
      )}
    </div>
  );
}

/** World 4: Bioluminescent Future Fluid (inspired by design2027.zensciences.com) */
function BioluminescentBackdrop({
  progress,
  sky,
  audioTime,
  grainUri,
}: {
  progress: number;
  sky: InterpolatedSky;
  audioTime: number;
  grainUri: string;
}) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const spores = useMemo(() => makeParticles(5401, 28), []);
  const stars = useMemo(() => makeStarSeeds(5502, 70), []);

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w < 1 || h < 1) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const pw = Math.max(1, Math.round(w * dpr));
    const ph = Math.max(1, Math.round(h * dpr));
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw;
      cv.height = ph;
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
    }
    const c = cv.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);

    // Subtle deep-water stars / distant bioluminescent specks
    for (const st of stars) {
      const tw = 0.35 + 0.65 * Math.sin(audioTime * st.sp + st.ph);
      c.fillStyle = `rgba(148,238,255,${(tw * 0.48).toFixed(3)})`;
      c.beginPath();
      c.arc(st.x * w, st.y * h, st.r * 0.85, 0, Math.PI * 2);
      c.fill();
    }

    const drawJelly = (
      cx: number,
      cy: number,
      rad: number,
      hue: string,
      glowHue: string,
      phase: number,
      opacity: number
    ) => {
      const pulse = 0.92 + 0.08 * Math.sin(audioTime * 1.45 + phase);
      const rx = rad * pulse;
      const ry = rad * (0.76 + (1 - pulse) * 0.8);

      c.save();
      c.translate(cx, cy);
      c.rotate(Math.sin(audioTime * 0.5 + phase) * 0.08);

      // Ambient underwater bioluminescent halo
      const halo = c.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx * 2.4);
      halo.addColorStop(0, glowHue);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = halo;
      c.beginPath();
      c.arc(0, 0, rx * 2.4, 0, Math.PI * 2);
      c.fill();

      // Flowing translucent tentacles
      c.globalAlpha = opacity * 0.72;
      c.strokeStyle = hue;
      c.lineWidth = Math.max(1.2, rad * 0.032);
      for (let t = -3; t <= 3; t++) {
        c.beginPath();
        const startX = t * rx * 0.24;
        const startY = ry * 0.14;
        c.moveTo(startX, startY);
        const len = rad * (2.1 + (Math.abs(t) % 2) * 0.55);
        for (let s = 1; s <= 12; s++) {
          const frac = s / 12;
          const wx =
            startX +
            Math.sin(frac * 4.5 - audioTime * 1.9 + t * 0.8 + phase) * (10 + frac * 18);
          const wy = startY + frac * len;
          c.lineTo(wx, wy);
        }
        c.stroke();
      }

      // Translucent dome bell
      c.globalAlpha = opacity;
      const bellGrad = c.createRadialGradient(0, -ry * 0.35, 2, 0, 0, rx);
      bellGrad.addColorStop(0, 'rgba(220,252,255,0.68)');
      bellGrad.addColorStop(0.55, hue);
      bellGrad.addColorStop(1, 'rgba(18,52,92,0.12)');
      c.fillStyle = bellGrad;
      c.beginPath();
      c.moveTo(-rx, ry * 0.18);
      c.bezierCurveTo(-rx, -ry * 1.15, rx, -ry * 1.15, rx, ry * 0.18);
      // Scalloped lower rim
      for (let k = 3; k >= -3; k--) {
        const nx = (k / 3) * rx;
        c.quadraticCurveTo(nx + rx * 0.15, ry * 0.04 + (k % 2) * 6, nx, ry * 0.18);
      }
      c.closePath();
      c.fill();

      c.strokeStyle = 'rgba(210,250,255,0.55)';
      c.lineWidth = 1.2;
      c.stroke();
      c.restore();
    };

    // 3 jellyfish gliding gracefully through different scroll depths
    drawJelly(
      w * (0.22 + Math.sin(progress * Math.PI * 1.6) * 0.08),
      h * (0.72 - progress * 0.44),
      clamp(Math.min(w, h) * 0.085, 42, 74),
      'rgba(92,226,255,0.44)',
      'rgba(72,216,255,0.22)',
      0,
      0.86
    );
    drawJelly(
      w * (0.8 - Math.cos(progress * Math.PI * 1.4) * 0.09),
      h * (0.24 + progress * 0.46),
      clamp(Math.min(w, h) * 0.068, 34, 58),
      'rgba(168,120,255,0.42)',
      'rgba(156,96,255,0.2)',
      1.9,
      0.78
    );
    drawJelly(
      w * (0.58 + Math.sin(progress * Math.PI * 2.2) * 0.18),
      h * (0.84 - progress * 0.56),
      clamp(Math.min(w, h) * 0.046, 24, 42),
      'rgba(84,250,198,0.42)',
      'rgba(74,244,192,0.18)',
      3.7,
      0.72
    );
  }, [audioTime, progress, stars]);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden select-none"
      style={{ background: sky.gradient, zIndex: 0 }}
      aria-hidden="true"
    >
      {/* Refractive bioluminescent aurora wave bands */}
      <div
        className="absolute -left-[10%] top-[12%] w-[120%] h-[34vh] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse 64% 48% at 50% 50%, rgba(62,222,255,0.22), rgba(142,88,255,0.12) 48%, transparent 78%)',
          animation: 'auroraShift 11s ease-in-out infinite',
        }}
      />
      <div
        className="absolute -left-[10%] bottom-[8%] w-[120%] h-[32vh] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse 62% 46% at 45% 50%, rgba(66,245,198,0.18), rgba(44,148,224,0.1) 48%, transparent 78%)',
          animation: 'auroraShift 14s ease-in-out -4s infinite',
        }}
      />

      {/* Live animated bioluminescent jellyfish & tentacle canvas */}
      <canvas ref={cvRef} className="absolute inset-0" />

      {/* Rising glowing spores */}
      <div className="absolute inset-0">
        {spores.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${s.left.toFixed(1)}%`,
              bottom: '-4vh',
              width: `${(2.5 + s.size * 3).toFixed(1)}px`,
              height: `${(2.5 + s.size * 3).toFixed(1)}px`,
              background:
                i % 3 === 0
                  ? 'rgba(104,236,255,0.75)'
                  : i % 3 === 1
                    ? 'rgba(182,138,255,0.7)'
                    : 'rgba(98,252,204,0.72)',
              animation: `sporeRise ${(s.duration + 6).toFixed(2)}s linear ${s.delay.toFixed(2)}s infinite`,
            }}
          />
        ))}
      </div>

      {grainUri && (
        <div
          className="absolute inset-0 opacity-55"
          style={{ backgroundImage: `url(${grainUri})` }}
        />
      )}
    </div>
  );
}

/** World 5: Human Editorial Data Canvas (inspired by copingwithcapitalism.com) */
function EditorialMatrixBackdrop({
  progress,
  sky,
  audioTime,
  grainUri,
}: {
  progress: number;
  sky: InterpolatedSky;
  audioTime: number;
  grainUri: string;
}) {
  const cvRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w < 1 || h < 1) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const pw = Math.max(1, Math.round(w * dpr));
    const ph = Math.max(1, Math.round(h * dpr));
    if (cv.width !== pw || cv.height !== ph) {
      cv.width = pw;
      cv.height = ph;
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
    }
    const c = cv.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);

    // Crisp dot-matrix field representing individual voices pulsing with scroll wave
    const step = w < 640 ? 44 : 52;
    const cols = Math.ceil(w / step) + 1;
    const rows = Math.ceil(h / step) + 1;
    const waveX = w * (0.2 + 0.6 * Math.sin(progress * Math.PI * 1.4) ** 2);
    const waveY = h * (0.15 + 0.7 * progress);
    const baseRgb = sky.isDark ? '242,246,255' : '17,17,22';
    const hiRgb = sky.isDark ? '138,186,255' : '27,82,210';

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * step + step * 0.5;
        const y = r * step + step * 0.5;
        const dist = Math.hypot(x - waveX, y - waveY);
        const pulse = Math.max(0, 1 - dist / (Math.min(w, h) * 0.42));
        const ripple = 0.5 + 0.5 * Math.sin(dist * 0.024 - audioTime * 1.8);
        const active = pulse * (0.45 + ripple * 0.55);

        if (active > 0.14) {
          c.fillStyle = `rgba(${hiRgb},${(0.18 + active * 0.58).toFixed(3)})`;
          c.beginPath();
          c.arc(x, y, 1.8 + active * 2.9, 0, Math.PI * 2);
          c.fill();
        } else {
          c.fillStyle = `rgba(${baseRgb},${sky.isDark ? '0.13' : '0.1'})`;
          c.beginPath();
          c.arc(x, y, 1.35, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
  }, [audioTime, progress, sky.isDark]);

  const accent = sky.isDark ? '#b8d4ff' : '#1b52d2';
  const ruleColor = sky.isDark ? 'rgba(246,248,252,0.16)' : 'rgba(17,17,22,0.12)';

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden select-none"
      style={{ background: sky.gradient, zIndex: 0 }}
      aria-hidden="true"
    >
      {/* Animated human-data dot matrix */}
      <canvas ref={cvRef} className="absolute inset-0" />

      {/* Oversized faint rotating 12-ray starburst emblem watermark */}
      <svg
        viewBox="0 0 200 200"
        className="absolute -right-[14vw] top-[14vh] w-[48vw] max-w-[520px] opacity-[0.09]"
        style={{
          color: accent,
          transform: `rotate(${(progress * 260).toFixed(1)}deg)`,
        }}
      >
        {Array.from({ length: 12 }, (_, i) => (
          <line
            key={i}
            x1="100"
            y1="100"
            x2="100"
            y2="14"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
            transform={`rotate(${i * 30} 100 100)`}
          />
        ))}
      </svg>

      {/* Signature vertical scroll hairline spine */}
      <div
        className="absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2"
        style={{ backgroundColor: ruleColor }}
      />
      <div
        className="absolute left-1/2 top-[16vh] w-[2px] -translate-x-1/2 rounded-full origin-top"
        style={{
          height: '68vh',
          backgroundColor: accent,
          opacity: 0.35,
          transform: `translateX(-50%) scaleY(${Math.max(0.05, progress).toFixed(3)})`,
        }}
      />

      {/* Quiet spinning 12-ray cobalt badge mark in lower-left corner */}
      <svg
        viewBox="0 0 40 40"
        className="hidden sm:block absolute left-7 bottom-24 w-7 h-7 opacity-75"
        style={{
          color: accent,
          animation: 'slowSpin 24s linear infinite',
        }}
      >
        {Array.from({ length: 12 }, (_, i) => (
          <line
            key={i}
            x1="20"
            y1="20"
            x2="20"
            y2="4"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            transform={`rotate(${i * 30} 20 20)`}
          />
        ))}
      </svg>

      {grainUri && (
        <div
          className="absolute inset-0 opacity-60"
          style={{ backgroundImage: `url(${grainUri})` }}
        />
      )}
    </div>
  );
}

/** World 6: Architectural Light/Dark Kinetic Split (inspired by playinteractive.it/en/) */
function ArchitecturalBackdrop({
  progress,
  sky,
  grainUri,
}: {
  progress: number;
  sky: InterpolatedSky;
  grainUri: string;
}) {
  const ghostInk = sky.isDark ? 'rgba(246,241,226,0.068)' : 'rgba(18,18,22,0.058)';
  const ruleInk = sky.isDark ? 'rgba(246,241,226,0.12)' : 'rgba(18,18,22,0.1)';
  const accentStroke = sky.isDark ? 'rgba(240,190,74,0.34)' : 'rgba(18,18,22,0.22)';
  const slideX = (progress - 0.5) * -320;
  const slideY = (progress - 0.5) * 180;

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden select-none"
      style={{ background: sky.gradient, zIndex: 0 }}
      aria-hidden="true"
    >
      {/* Crisp architectural drafting grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            linear-gradient(to right, ${ruleInk} 1px, transparent 1px),
            linear-gradient(to bottom, ${ruleInk} 1px, transparent 1px)
          `,
          backgroundSize: '120px 120px',
          opacity: 0.48,
        }}
      />

      {/* Oversized vertical rotated kinetic display word along left edge (signature playinteractive.it) */}
      <div
        className="hidden sm:block absolute left-14 top-1/2 origin-center will-change-transform uppercase tracking-[0.04em] font-semibold leading-none whitespace-nowrap"
        style={{
          color: ghostInk,
          fontSize: 'clamp(5.5rem, 13vw, 11.5rem)',
          fontFamily: '"Urbanist", system-ui, sans-serif',
          transform: `translate(-50%, calc(-50% + ${slideY.toFixed(1)}px)) rotate(-90deg)`,
        }}
      >
        KALYANI · INTERACTIVE
      </div>

      {/* Oversized horizontal kinetic background phrase sliding across scroll */}
      <div
        className="absolute left-1/2 bottom-[14vh] will-change-transform uppercase tracking-[-0.03em] font-light leading-none whitespace-nowrap"
        style={{
          color: ghostInk,
          fontSize: 'clamp(4.5rem, 13vw, 11rem)',
          fontFamily: '"Urbanist", system-ui, sans-serif',
          transform: `translateX(calc(-50% + ${slideX.toFixed(1)}px))`,
        }}
      >
        KERALA · GOLD · ECHO
      </div>

      {/* Signature circular architectural monogram frame (inspired by playinteractive 'pi' ring) */}
      <div
        className="absolute right-[7vw] top-[16vh] w-28 h-28 sm:w-40 sm:h-40 rounded-full border flex items-center justify-center will-change-transform"
        style={{
          borderColor: accentStroke,
          transform: `rotate(${(progress * 180).toFixed(1)}deg)`,
        }}
      >
        <span
          className="text-3xl sm:text-5xl font-light tracking-tight"
          style={{
            color: sky.isDark ? 'rgba(246,241,226,0.22)' : 'rgba(18,18,22,0.16)',
            fontFamily: '"Urbanist", system-ui, sans-serif',
            transform: `rotate(${(-progress * 180).toFixed(1)}deg)`,
          }}
        >
          ka
        </span>
      </div>

      {/* Subtle architectural diagonal compass hairline */}
      <svg className="absolute inset-0 w-full h-full opacity-55" viewBox="0 0 100 100" preserveAspectRatio="none">
        <line
          x1="0"
          y1={82 - progress * 24}
          x2="100"
          y2={18 + progress * 24}
          stroke={ruleInk}
          strokeWidth="0.18"
        />
      </svg>

      {grainUri && (
        <div
          className="absolute inset-0 opacity-45"
          style={{ backgroundImage: `url(${grainUri})` }}
        />
      )}
    </div>
  );
}

export function SongBackdrop({
  theme,
  progress,
  sky,
  isPlaying,
  audioTime,
}: SongBackdropProps) {
  const grainUri = useMemo(() => getFilmGrainUri(17), []);

  switch (theme.backdropMode) {
    case 'halftone-sky':
      return (
        <SkyBackdrop
          progress={progress}
          sky={sky}
          isPlaying={isPlaying}
          audioTime={audioTime}
        />
      );
    case 'midnight-rain':
      return (
        <SeparatenessBackdrop
          progress={progress}
          sky={sky}
          audioTime={audioTime}
          grainUri={grainUri}
        />
      );
    case 'rose-dusk':
      return (
        <JammieRunwayBackdrop
          progress={progress}
          sky={sky}
          grainUri={grainUri}
        />
      );
    case 'monsoon-slate':
      return (
        <BioluminescentBackdrop
          progress={progress}
          sky={sky}
          audioTime={audioTime}
          grainUri={grainUri}
        />
      );
    case 'mehfil-amber':
      return (
        <EditorialMatrixBackdrop
          progress={progress}
          sky={sky}
          audioTime={audioTime}
          grainUri={grainUri}
        />
      );
    case 'kasavu-emerald':
      return (
        <ArchitecturalBackdrop
          progress={progress}
          sky={sky}
          grainUri={grainUri}
        />
      );
  }
}
