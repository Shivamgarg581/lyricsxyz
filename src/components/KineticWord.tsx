import {
  SongCardStyle,
  SongScript,
  WordCue,
  clamp,
  computeSyllableFill,
  easeOutCubic,
} from '../engine/syncEngine';

interface KineticWordProps {
  word: WordCue;
  audioTime: number;
  lineStart: number;
  onPaper: 'none' | 'paper' | 'verm' | 'lilac' | 'ink' | 'grid';
  isSkyDark: boolean;
  accentColor: string;
  accentOnDark: string;
  script: SongScript;
  cardStyle: SongCardStyle;
  onJump: (time: number) => void;
}

export function KineticWord({
  word,
  audioTime,
  lineStart,
  onPaper,
  isSkyDark,
  accentColor,
  accentOnDark,
  script,
  cardStyle,
  onJump,
}: KineticWordProps) {
  // Entrance progress begins slightly before the word is sung for anticipation
  const lead = 0.22;
  const isIntroTitle = lineStart === 0;
  const enterT = isIntroTitle ? 1 : clamp((audioTime - (word.start - lead)) / 0.36, 0, 1);
  const eased = easeOutCubic(enterT);
  const isSung = audioTime >= word.end;
  const isActive = audioTime >= word.start && audioTime < word.end;
  const syllableFills = isIntroTitle
    ? word.syllables.map(() => 1)
    : computeSyllableFill(word, audioTime);

  const isIndic = script !== 'latin';
  const motionMult = isIndic ? 0.45 : cardStyle === 'minimal' ? 0.55 : 1;

  // Per-motion entrance offset (compositor-only transforms, no double scaling)
  const inv = 1 - eased;
  let tx = word.dx * 0.24 * motionMult;
  let ty = word.dy * 0.22 * motionMult;
  let rot = word.rot * 0.55 * motionMult;
  let animScale = 1;

  switch (word.motion) {
    case 'rise':
      ty += inv * 18 * motionMult;
      break;
    case 'drift':
      tx += inv * (word.dx >= 0 ? 14 : -14) * motionMult;
      ty += inv * 7 * motionMult;
      break;
    case 'snap':
      ty += inv * -12 * motionMult;
      animScale *= 1 + inv * 0.06;
      break;
    case 'swing':
      rot += inv * 6 * motionMult;
      ty += inv * 10 * motionMult;
      break;
    case 'zoom':
      animScale *= 0.92 + eased * 0.08;
      break;
    case 'ink':
      ty += inv * 7 * motionMult;
      break;
  }

  // Active word gently lifts forward without colliding into neighbors
  if (isActive) animScale *= isIndic ? 1.028 : 1.035;

  // Color system adapts cleanly to sheet surface, dynamic chapter light/dark, OR naked sky
  const darkSurface =
    cardStyle === 'torn'
      ? onPaper === 'ink' || onPaper === 'verm' || (onPaper === 'none' && isSkyDark)
      : cardStyle === 'parchment'
        ? onPaper === 'ink' || onPaper === 'verm' || (onPaper === 'none' && isSkyDark)
        : cardStyle === 'ghazal' || cardStyle === 'kasavu'
          ? isSkyDark
          : cardStyle === 'glass-rain' || cardStyle === 'minimal'
            ? true
            : isSkyDark;

  const baseInk = darkSurface ? 'rgba(246,241,228,0.62)' : 'rgba(18,18,24,0.52)';
  const fillInk =
    word.style === 'vermilion' && onPaper !== 'verm'
      ? darkSurface
        ? accentOnDark
        : accentColor
      : isActive && (cardStyle === 'ghazal' || cardStyle === 'kasavu' || cardStyle === 'glass-rain')
        ? darkSurface
          ? accentOnDark
          : accentColor
        : darkSurface
          ? '#f8f3ea'
          : '#121218';

  const accentUnderline =
    onPaper === 'verm' ? '#fff7ed' : darkSurface ? accentOnDark : accentColor;

  // Keep unsung words legible as a crisp silhouette before the vocal hits
  const settledOpacity = isIntroTitle
    ? 1
    : audioTime < word.start - lead
      ? 0.78
      : 0.78 + eased * 0.22;

  // Single-source typographic scale so layout boxes match rendered glyphs cleanly
  const fontSizeEm =
    word.style === 'hero'
      ? Math.min(isIndic ? 1.18 : 1.24, Math.max(1.06, 0.88 + word.scale * 0.2))
      : word.style === 'accent'
        ? 1.07
        : word.style === 'whisper'
          ? 0.94
          : 0.98;

  const isItalicStyle =
    !isIndic &&
    (word.style === 'whisper' ||
      (cardStyle === 'parchment' && word.style === 'hero') ||
      (cardStyle === 'minimal' && word.style === 'accent'));

  return (
    <button
      type="button"
      onClick={() => onJump(word.start)}
      title={`Jump to "${word.text}"`}
      className="relative inline-flex items-baseline cursor-pointer bg-transparent border-0 p-0 m-0 focus-visible:outline-2 focus-visible:outline-offset-4 rounded-sm will-change-transform"
      style={{
        outlineColor: accentColor,
        transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${animScale.toFixed(3)})`,
        opacity: isSung ? (word.style === 'whisper' ? 0.94 : 1) : settledOpacity,
        fontSize: `${fontSizeEm.toFixed(2)}em`,
        letterSpacing: isIndic
          ? '0em'
          : word.style === 'whisper'
            ? '0.05em'
            : word.style === 'hero'
              ? '-0.025em'
              : '-0.012em',
        fontStyle: isItalicStyle ? 'italic' : 'normal',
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
              className={`relative inline-block px-[0.12em] -mx-[0.12em] ${isIndic ? 'py-1.5' : 'py-0.5'}`}
              style={{
                color: 'transparent',
                backgroundImage: `linear-gradient(90deg, ${fillInk} 0%, ${fillInk} ${pct}%, ${baseInk} ${pct}%, ${baseInk} 100%)`,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
              }}
            >
              {syl}
              {/* Delicate syllable/word underline sweep while actively sung */}
              {fill > 0.04 && fill < 0.99 && (
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 ${isIndic ? 'bottom-0.5' : 'bottom-0'} h-[2px] origin-left rounded-full`}
                  style={{
                    backgroundColor: accentUnderline,
                    opacity: 0.9,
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
