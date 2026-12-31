import { useMemo } from 'react';
import { LyricLine, rng, tornPath } from '../engine/syncEngine';

interface TornPaperSheetProps {
  variant: LyricLine['paper'];
  seed: number;
  width?: number;
  height?: number;
  className?: string;
}

let cachedFiberUri: string | null = null;

function getPaperFiberUri(): string {
  if (cachedFiberUri) return cachedFiberUri;
  if (typeof document === 'undefined') return '';
  const s = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const c = cv.getContext('2d');
  if (!c) return '';
  const r = rng(42);
  const im = c.createImageData(s, s);
  const d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = r();
    if (v < 0.42) {
      d[i] = 46;
      d[i + 1] = 38;
      d[i + 2] = 28;
      d[i + 3] = Math.round(r() * r() * 24);
    } else if (v < 0.72) {
      d[i] = 255;
      d[i + 1] = 252;
      d[i + 2] = 244;
      d[i + 3] = Math.round(r() * r() * 22);
    }
  }
  c.putImageData(im, 0, 0);
  c.lineCap = 'round';
  for (let i = 0; i < 180; i++) {
    const x0 = r() * s;
    const y0 = r() * s;
    const ang = r() * Math.PI * 2;
    const len = 4 + r() * 14;
    const bend = (r() - 0.5) * len * 0.6;
    const x1 = x0 + Math.cos(ang) * len;
    const y1 = y0 + Math.sin(ang) * len;
    const mx = (x0 + x1) / 2 - Math.sin(ang) * bend;
    const my = (y0 + y1) / 2 + Math.cos(ang) * bend;
    c.strokeStyle =
      r() < 0.62
        ? `rgba(52,42,30,${(0.03 + r() * 0.05).toFixed(3)})`
        : `rgba(255,253,246,${(0.04 + r() * 0.06).toFixed(3)})`;
    c.lineWidth = 0.5 + r() * 0.65;
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(mx, my, x1, y1);
    c.stroke();
  }
  cachedFiberUri = cv.toDataURL();
  return cachedFiberUri;
}

const FILL_MAP: Record<Exclude<LyricLine['paper'], 'none'>, { fill: string; rim: string }> = {
  paper: { fill: '#f7f4ee', rim: '#ffffff' },
  grid: { fill: '#f7f4ee', rim: '#ffffff' },
  verm: { fill: '#ee5a2c', rim: '#fff8f2' },
  lilac: { fill: '#c9cdea', rim: '#ffffff' },
  ink: { fill: '#16161d', rim: 'rgba(246,241,228,0.88)' },
};

export function TornPaperSheet({
  variant,
  seed,
  width = 860,
  height = 310,
  className = '',
}: TornPaperSheetProps) {
  const fiberUri = useMemo(() => getPaperFiberUri(), []);
  const paths = useMemo(() => {
    if (variant === 'none') return null;
    const amp = Math.max(7, Math.min(width, height) * 0.042);
    return {
      rim: tornPath(width, height, seed, 0, amp * 0.52, 10),
      body: tornPath(width, height, seed + 7, amp * 0.55, amp * 0.9, 8),
    };
  }, [variant, seed, width, height]);

  if (variant === 'none' || !paths) return null;
  const colors = FILL_MAP[variant];
  const patId = `tp-${seed}`;

  return (
    <div
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      {/* Grounded contact shadow matching saved pyhe.me style */}
      <div
        className="absolute inset-[10%_5%_6%] rounded-2xl"
        style={{
          background:
            variant === 'ink'
              ? 'rgba(5,6,18,0.58)'
              : 'rgba(28,24,64,0.34)',
          boxShadow:
            variant === 'ink'
              ? '0 22px 46px 14px rgba(5,6,18,0.52)'
              : '0 20px 44px 12px rgba(28,24,64,0.28)',
        }}
      />
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="relative block w-full h-full overflow-visible"
      >
        <defs>
          {variant === 'grid' && (
            <pattern id={`${patId}-g`} width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="11" cy="11" r="1.15" fill="#16161d" opacity="0.18" />
            </pattern>
          )}
          {fiberUri && (
            <pattern id={`${patId}-f`} width="256" height="256" patternUnits="userSpaceOnUse">
              <image href={fiberUri} width="256" height="256" />
            </pattern>
          )}
        </defs>
        <path d={paths.rim} fill={colors.rim} />
        <path d={paths.body} fill={colors.fill} />
        {variant === 'grid' && <path d={paths.body} fill={`url(#${patId}-g)`} />}
        {fiberUri && (
          <path
            d={paths.body}
            fill={`url(#${patId}-f)`}
            opacity={variant === 'ink' ? 0.35 : 0.9}
          />
        )}
      </svg>
    </div>
  );
}
