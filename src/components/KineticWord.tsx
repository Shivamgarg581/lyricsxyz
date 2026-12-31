import { WordCue, clamp, computeSyllableFill, easeOutCubic } from '../engine/syncEngine';

interface KineticWordProps {
  word: WordCue;
  audioTime: number;
  lineStart: number;
  onPaper: 'none' | 'paper' | 'verm' | 'lilac' | 'ink' | 'grid';
  isSkyDark: boolean;
  onJump: (time: number) => void;
}

export function KineticWord({
  word,
  audioTime,
  lineStart,
  onPaper,
  isSkyDark,
  onJump,
}: KineticWordProps) {
  // Entrance progress begins slightly before the word is sung for anticipation
  const lead = 0.22;
  const isIntroTitle = lineStart === 0;
  const enterT = isIntroTitle ? 1 : clamp((audioTime - (word.start - lead)) / 0.36, 0, 1);
  const eased = easeOutCubic(enterT);
  const isSung = audioTime >= word.end;
  const isActive = audioTime >= word.start && audioTime < word.end;
  const syllableFills = isIntroTitle ? word.syllables.map(() => 1) : computeSyllableFill(word, audioTime);

  // Per-motion entrance offset (compositor-only transforms, no double scaling)
  const inv = 1 - eased;
  let tx = word.dx * 0.26;
  let ty = word.dy * 0.24;
  let rot = word.rot * 0.6;
  let animScale = 1;

  switch (word.motion) {
    case 'rise':
      ty += inv * 22;
      break;
    case 'drift':
      tx += inv * (word.dx >= 0 ? 16 : -16);
      ty += inv * 8;
      break;
    case 'snap':
      ty += inv * -14;
      animScale *= 1 + inv * 0.08;
      break;
    case 'swing':
      rot += inv * 7;
      ty += inv * 12;
      break;
    case 'zoom':
      animScale *= 0.9 + eased * 0.1;
      break;
    case 'ink':
      ty += inv * 8;
      break;
  }

  // Active word gently lifts forward without colliding into neighbors
  if (isActive) animScale *= 1.035;

  // Color system adapts cleanly to sheet surface OR naked sky
  const darkSurface = onPaper === 'ink' || onPaper === 'verm' || (onPaper === 'none' && isSkyDark);
  const baseInk = darkSurface ? 'rgba(246,241,228,0.58)' : 'rgba(22,22,29,0.5)';
  const fillInk =
    word.style === 'vermilion' && onPaper !== 'verm'
      ? '#ee5a2c'
      : darkSurface
        ? '#f6f1e4'
        : '#16161d';
  const accentUnderline =
    onPaper === 'verm'
      ? '#fff7ed'
      : word.style === 'vermilion' || word.style === 'hero'
        ? '#ee5a2c'
        : fillInk;

  // Keep unsung words legible as a crisp silhouette before the vocal hits
  const settledOpacity = isIntroTitle
    ? 1
    : audioTime < word.start - lead
      ? 0.72
      : 0.72 + eased * 0.28;

  // Single-source typographic scale so layout boxes match rendered glyphs cleanly
  const fontSizeEm =
    word.style === 'hero'
      ? Math.min(1.24, Math.max(1.08, 0.88 + word.scale * 0.22))
      : word.style === 'accent'
        ? 1.08
        : word.style === 'whisper'
          ? 0.94
          : 0.98;

  return (
    <button
      type="button"
      onClick={() => onJump(word.start)}
      title={`Jump to "${word.text}"`}
      className="relative inline-flex items-baseline cursor-pointer bg-transparent border-0 p-0 m-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ee5a2c] rounded-sm will-change-transform"
      style={{
        transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${animScale.toFixed(3)})`,
        opacity: isSung ? (word.style === 'whisper' ? 0.92 : 1) : settledOpacity,
        fontSize: `${fontSizeEm.toFixed(2)}em`,
        letterSpacing: word.style === 'whisper' ? '0.05em' : word.style === 'hero' ? '-0.025em' : '-0.012em',
        fontStyle: word.style === 'whisper' ? 'italic' : 'normal',
        transition: 'opacity 140ms linear',
      }}
    >
      <span className="inline-flex items-baseline whitespace-nowrap">
        {word.syllables.map((syl, i) => {
          const fill = syllableFills[i] ?? 0;
          const pct = Math.round(fill * 100);
          return (
            <span
              key={`${syl}-${i}`}
              className="relative inline-block"
              style={{
                color: 'transparent',
                backgroundImage: `linear-gradient(90deg, ${fillInk} 0%, ${fillInk} ${pct}%, ${baseInk} ${pct}%, ${baseInk} 100%)`,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
              }}
            >
              {syl}
              {/* Delicate syllable underline sweep while actively sung */}
              {fill > 0.04 && fill < 0.99 && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-0.5 h-[2px] origin-left rounded-full"
                  style={{
                    backgroundColor: accentUnderline,
                    opacity: 0.85,
                    transform: `scaleX(${fill.toFixed(3)})`,
                  }}
                />
              )}
            </span>
          );
        })}
      </span>
    </button>
  );
}
