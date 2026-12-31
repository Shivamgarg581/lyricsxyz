import { LyricLine, computeLineMotion, pickEntryDir } from '../engine/syncEngine';
import { KineticWord } from './KineticWord';
import { TornPaperSheet } from './TornPaperSheet';

interface ScrollLyricRowProps {
  line: LyricLine;
  index: number;
  isFirstInSection: boolean;
  sectionLabel: string;
  sectionMood: string;
  rel: number;
  audioTime: number;
  isSkyDark: boolean;
  isPlaying: boolean;
  isCompact: boolean;
  onJump: (time: number) => void;
  onTogglePlay: () => void;
  registerEl: (el: HTMLElement | null) => void;
}

const ROW_TILTS = [-2.1, 1.8, -1.2, 2.3, -1.7, 1.1, -2.5, 1.5];

export function ScrollLyricRow({
  line,
  index,
  isFirstInSection,
  sectionLabel,
  sectionMood,
  rel,
  audioTime,
  isSkyDark,
  isPlaying,
  isCompact,
  onJump,
  onTogglePlay,
  registerEl,
}: ScrollLyricRowProps) {
  const dir = pickEntryDir(index);
  const baseTilt = line.paper === 'none' ? 0 : ROW_TILTS[index % ROW_TILTS.length];
  const rawPose = computeLineMotion(rel, dir, baseTilt);
  const tx = isCompact ? rawPose.tx * 0.3 : rawPose.tx;
  const ty = isCompact ? rawPose.ty * 0.65 : rawPose.ty;
  const rot = isCompact ? rawPose.rot * 0.55 : rawPose.rot;
  const pose = { ...rawPose, tx, ty, rot };
  const isNear = Math.abs(rel) < 2.2;
  const isActive = audioTime >= line.start && audioTime < line.end;
  const isIntro = index === 0;
  const isInterlude = line.section === 'interlude1' || line.section === 'interlude2';
  const isFinale = line.id === 'end-0';

  // Physical horizontal placement across the flowing vertical ribbon
  const alignWrapper =
    line.align === 'left'
      ? 'justify-start sm:pl-[4vw]'
      : line.align === 'right'
        ? 'justify-end sm:pr-[4vw]'
        : 'justify-center';

  const textAlign =
    line.align === 'left'
      ? 'justify-start text-left'
      : line.align === 'right'
        ? 'justify-end text-right'
        : 'justify-center text-center';

  const minHeightCls = isIntro
    ? 'min-h-[82vh]'
    : isInterlude
      ? 'min-h-[58vh]'
      : isFinale
        ? 'min-h-[78vh]'
        : 'min-h-[38vh] sm:min-h-[42vh]';

  const onPaper = line.paper;
  const darkSurface =
    onPaper === 'ink' || onPaper === 'verm' || (onPaper === 'none' && isSkyDark);
  const metaColor = darkSurface ? 'rgba(246,241,228,0.72)' : 'rgba(22,22,29,0.62)';
  const fgNoteColor = darkSurface ? '#f6f1e4' : '#16161d';
  const sectionInk = isSkyDark ? 'rgba(246,241,228,0.78)' : 'rgba(22,22,29,0.68)';

  return (
    <section
      ref={registerEl}
      data-testid={isActive ? 'active-lyric' : `lyric-row-${line.id}`}
      data-line-id={line.id}
      data-dir={dir}
      className={`relative w-full flex flex-col justify-center ${minHeightCls} px-5 sm:px-10 py-8 sm:py-10`}
    >
      {/* Editorial chapter divider printed quietly above each new section */}
      {isFirstInSection && !isIntro && (
        <div
          className="mx-auto mb-8 sm:mb-10 flex items-center gap-3 text-xs tracking-[0.14em]"
          style={{
            color: sectionInk,
            opacity: Math.min(1, Math.max(0.25, pose.opacity)),
            transform: `translate3d(0, ${(rel * -14).toFixed(1)}px, 0)`,
          }}
        >
          <span className="block w-8 h-px" style={{ backgroundColor: sectionInk }} />
          <span>{sectionLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="opacity-80">{sectionMood}</span>
          <span className="block w-8 h-px" style={{ backgroundColor: sectionInk }} />
        </div>
      )}

      <div className={`w-full max-w-6xl mx-auto flex ${alignWrapper}`}>
        <div
          className={`relative w-full ${
            isCompact ? 'max-w-[90vw]' : 'max-w-[min(92vw,760px)]'
          } will-change-transform`}
          style={{
            transform: `translate3d(${pose.tx.toFixed(1)}px, ${pose.ty.toFixed(1)}px, 0) rotate(${pose.rot.toFixed(2)}deg) scale(${pose.scale.toFixed(3)})`,
            opacity: isIntro && Math.abs(rel) < 0.35 ? 1 : pose.opacity,
          }}
        >
          {/* Decorative deckle-edge torn paper backing */}
          {isNear && onPaper !== 'none' && (
            <TornPaperSheet
              variant={onPaper}
              seed={17 + index * 13}
              className="absolute inset-0 -mx-2 sm:-mx-4 -my-2 sm:-my-4"
            />
          )}

          {/* Subtle anchor pin dot on active/paper cards (echoing pyhe.me recognition pins) */}
          {isNear && onPaper !== 'none' && (
            <span
              aria-hidden="true"
              className="absolute left-1/2 -top-1.5 -translate-x-1/2 w-3 h-3 rounded-full z-20 transition-transform duration-300"
              style={{
                backgroundColor: onPaper === 'verm' ? '#fff7ed' : onPaper === 'ink' ? '#f6f1e4' : '#16161d',
                boxShadow: '0 0 0 2px rgba(255,255,255,0.65), 0 3px 8px rgba(10,12,40,0.32)',
                transform: `translateX(-50%) scale(${isActive ? 1.25 : 0.9})`,
              }}
            />
          )}

          <div
            className={`relative z-10 ${
              onPaper === 'none'
                ? 'px-3 py-6 sm:px-6 sm:py-8'
                : 'px-6 py-8 sm:px-11 sm:py-10'
            }`}
          >
            {/* Quiet line index & direction-free editorial label */}
            <div
              className={`flex items-center gap-2 text-[11px] sm:text-xs tracking-[0.12em] mb-3 sm:mb-4 ${textAlign}`}
              style={{ color: metaColor }}
            >
              <span>{String(index + 1).padStart(2, '0')}</span>
              <span aria-hidden="true">·</span>
              <span>{sectionLabel}</span>
              {isIntro && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Banjaare</span>
                </>
              )}
            </div>

            {/* Word-by-word kinetic Hinglish typography with syllable highlighting */}
            <div
              className={`flex flex-wrap items-baseline gap-x-3.5 sm:gap-x-6 gap-y-3.5 sm:gap-y-4 leading-[1.24] ${
                isIntro || isFinale
                  ? 'text-[clamp(2.4rem,6vw,4.5rem)]'
                  : 'text-[clamp(1.5rem,3.6vw,2.85rem)]'
              } ${textAlign}`}
            >
              {line.words.map((word, wIdx) => (
                <KineticWord
                  key={`${line.id}-${wIdx}`}
                  word={word}
                  audioTime={audioTime}
                  lineStart={line.start}
                  onPaper={onPaper}
                  isSkyDark={isSkyDark}
                  onJump={onJump}
                />
              ))}
            </div>

            {/* Optional quiet subtitle on intro / flute interludes / finale */}
            {line.note && (
              <p
                className={`mt-4 sm:mt-5 text-sm sm:text-base tracking-wide opacity-75 ${textAlign}`}
                style={{ color: fgNoteColor }}
              >
                {line.note}
              </p>
            )}

            {/* Intro Play trigger & gentle scroll cue */}
            {isIntro && (
              <div className="mt-7 flex flex-col items-center gap-5">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="px-7 py-3 rounded-full bg-[#16161d] text-[#f7f4ee] text-sm tracking-wide hover:bg-[#ee5a2c] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ee5a2c]"
                >
                  {isPlaying ? 'Pause Bairan' : 'Play Bairan'}
                </button>
                <div className="flex flex-col items-center gap-2 text-[11px] tracking-[0.18em] opacity-70">
                  <span>SCROLL</span>
                  <span
                    aria-hidden="true"
                    className="block w-px h-8 bg-[#16161d] animate-pulse"
                  />
                </div>
              </div>
            )}

            {/* Finale Replay CTA */}
            {isFinale && (
              <div className="mt-7 flex justify-center">
                <button
                  type="button"
                  onClick={() => onJump(0)}
                  className="px-6 py-2.5 rounded-full bg-[#f6f1e4] text-[#16161d] text-sm tracking-wide hover:bg-[#ee5a2c] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ee5a2c]"
                >
                  Back to Dawn
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
