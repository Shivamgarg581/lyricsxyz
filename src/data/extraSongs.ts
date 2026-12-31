import {
  LyricLine,
  SectionId,
  SongConfig,
  SongScript,
  WordCue,
  WordMotion,
  WordStyle,
  rng,
  splitWordUnits,
  syllableWeight,
} from '../engine/syncEngine';

interface CueSpec {
  id: string;
  section: SectionId;
  start: number;
  end: number;
  text: string;
  paper: LyricLine['paper'];
  align: LyricLine['align'];
  heroIndex?: number;
  accentIndex?: number;
  note?: string;
}

const MOTIONS: WordMotion[] = ['rise', 'drift', 'swing', 'snap', 'zoom', 'ink'];

function makeWordsForScript(
  lineText: string,
  start: number,
  end: number,
  seed: number,
  script: SongScript,
  heroIndex?: number,
  accentIndex?: number
): WordCue[] {
  const tokens = lineText.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const r = rng(seed);
  const weights = tokens.map((t, idx) => {
    const base = syllableWeight(t, script);
    return idx === heroIndex ? base * 1.18 : base;
  });
  const totalW = weights.reduce((a, b) => a + b, 0);
  let cursor = start;
  return tokens.map((text, idx) => {
    const span = ((end - start) * weights[idx]) / totalW;
    const wStart = cursor;
    const wEnd = idx === tokens.length - 1 ? end : cursor + span;
    cursor = wEnd;
    const style: WordStyle =
      idx === heroIndex
        ? 'hero'
        : idx === accentIndex
          ? 'accent'
          : text.endsWith('...')
            ? 'whisper'
            : 'normal';
    return {
      text,
      syllables: splitWordUnits(text, script),
      start: Number(wStart.toFixed(3)),
      end: Number(wEnd.toFixed(3)),
      dx: Math.round((r() - 0.5) * (script === 'latin' ? 12 : 6)),
      dy: Math.round((r() - 0.5) * (script === 'latin' ? 10 : 5)),
      scale:
        idx === heroIndex
          ? 1.42
          : idx === accentIndex
            ? 1.22
            : Number((0.94 + r() * 0.16).toFixed(2)),
      rot:
        script === 'latin'
          ? Number(((r() - 0.5) * 3.6).toFixed(2))
          : Number(((r() - 0.5) * 1.4).toFixed(2)),
      motion: MOTIONS[(seed + idx * 3) % MOTIONS.length],
      style,
    };
  });
}

function buildLines(
  specs: CueSpec[],
  script: SongScript,
  baseSeed: number
): LyricLine[] {
  return specs.map((spec, idx) => ({
    id: spec.id,
    section: spec.section,
    start: spec.start,
    end: spec.end,
    paper: spec.paper,
    align: spec.align,
    note: spec.note,
    words: makeWordsForScript(
      spec.text,
      spec.start,
      spec.end,
      baseSeed + idx * 17,
      script,
      spec.heroIndex,
      spec.accentIndex
    ),
  }));
}

/**
 * 1. I Met Her Again — Maan Panu
 * Real SRT cues: Maan_Panu_-_I_Met_Her_Again__Official_Music_Video__-_Maan_Panu_3d230953.srt
 */
export const I_MET_HER_AGAIN_SONG: SongConfig = {
  id: 'i-met-her-again',
  title: 'I Met Her Again',
  artist: 'Maan Panu',
  subtitle: 'Midnight Velvet & Rain Glass · Hinglish Editorial',
  audioSrc:
    '/assets/aistudio/Maan_Panu_-_I_Met_Her_Again__Official_Music_Video__-_Maan_Panu_9ce5a49c.mp3',
  srtSrc:
    '/assets/aistudio/Maan_Panu_-_I_Met_Her_Again__Official_Music_Video__-_Maan_Panu_3d230953.srt',
  duration: 244.392,
  theme: {
    id: 'midnight-rain',
    script: 'latin',
    scriptLabel: 'Hinglish',
    fontFamily: '"Instrument Serif", Georgia, serif',
    accent: '#68dcff',
    accentSoft: 'rgba(104, 220, 255, 0.16)',
    accentOnDark: '#9cebff',
    cardStyle: 'minimal',
    backdropMode: 'midnight-rain',
    motionPreset: 'velvet',
    motionScale: 0.78,
    tiltScale: 0.42,
    swatch: ['#07131e', '#3ab8e6', '#ffaa44'],
    tagline: 'Dual cyan & gold energy streams across cosmic nebulae',
  },
  skyKeyframes: [
    { p: 0.0, stops: ['#06080c', '#09121a', '#0d1d29', '#122532'], ink: '#eaf6fc', star: 0.8, glow: 0.45, tint: 0.02 },
    { p: 0.28, stops: ['#08131d', '#0f2536', '#183648', '#224452'], ink: '#edf8fd', star: 0.85, glow: 0.5, tint: 0.02 },
    { p: 0.55, stops: ['#120e1e', '#211632', '#352042', '#522e42'], ink: '#f8f2fa', star: 0.92, glow: 0.42, tint: 0.04 },
    { p: 0.8, stops: ['#1e1410', '#3a2216', '#62351e', '#94522a'], ink: '#fff4e4', star: 0.65, glow: 0.56, tint: 0.02 },
    { p: 1.0, stops: ['#261d1c', '#4b362b', '#875c3c', '#c88c4c'], ink: '#fff8ec', star: 0.4, glow: 0.68, tint: 0.01 },
  ],
  sections: [
    { id: 'intro', label: 'Intro', start: 0, end: 35.18, mood: 'Midnight rain' },
    { id: 'verse1', label: 'Verse 1', start: 35.18, end: 64.56, mood: 'Sau raaton mein' },
    { id: 'chorus1', label: 'Chorus', start: 64.56, end: 94.28, mood: 'Zinda yeh kalam' },
    { id: 'interlude1', label: 'Hum', start: 94.28, end: 113.19, mood: 'Soft candle hum' },
    { id: 'verse2', label: 'Verse 2', start: 113.19, end: 141.45, mood: 'Mauj mein mann' },
    { id: 'bridge', label: 'Reprise', start: 141.45, end: 173.29, mood: 'Maikhana & shama' },
    { id: 'outro', label: 'Finale', start: 173.29, end: 244.392, mood: 'Amber dawn' },
  ],
  navChapters: [
    { id: 'intro', label: 'Intro', start: 0 },
    { id: 'verse1', label: 'Verse 1', start: 35.18 },
    { id: 'chorus1', label: 'Chorus', start: 64.56 },
    { id: 'verse2', label: 'Verse 2', start: 113.19 },
    { id: 'bridge', label: 'Reprise', start: 141.45 },
    { id: 'outro', label: 'Finale', start: 173.29 },
  ],
  lines: buildLines(
    [
      { id: 'im-0', section: 'intro', start: 0, end: 17.8, text: 'I Met Her Again', paper: 'none', align: 'center', heroIndex: 0, note: 'Maan Panu · Candlelit rain-glass timeline synced to SRT' },
      { id: 'im-pre', section: 'intro', start: 17.8, end: 35.18, text: 'Khwaab to aankhon mein hain ab bhi...', paper: 'none', align: 'center', accentIndex: 0, note: 'Quiet opening breath' },
      { id: 'im-v1-1', section: 'verse1', start: 35.18, end: 38.14, text: 'Main unse mila sau raaton mein', paper: 'none', align: 'center', heroIndex: 3 },
      { id: 'im-v1-2', section: 'verse1', start: 38.14, end: 42.32, text: 'Unn sawan ki barsaaton mein', paper: 'none', align: 'left', heroIndex: 3 },
      { id: 'im-v1-3', section: 'verse1', start: 42.32, end: 49.28, text: 'Vo kehna chahte the shayad kuch', paper: 'none', align: 'right', accentIndex: 4 },
      { id: 'im-v1-4', section: 'verse1', start: 49.28, end: 55.64, text: 'Main dekh na paya aankhon mein', paper: 'none', align: 'center', heroIndex: 4 },
      { id: 'im-v1-5', section: 'verse1', start: 55.64, end: 57.74, text: 'Vo leke aaye the paimana', paper: 'none', align: 'left', heroIndex: 4 },
      { id: 'im-v1-6', section: 'verse1', start: 57.74, end: 60.18, text: 'Naapne mere dard yahan', paper: 'none', align: 'right', heroIndex: 2 },
      { id: 'im-v1-7', section: 'verse1', start: 60.18, end: 62.9, text: 'Dekh ke mujhko hasta hua', paper: 'none', align: 'left', accentIndex: 3 },
      { id: 'im-v1-8', section: 'verse1', start: 62.9, end: 64.56, text: 'Vo laut gaye phir jaane kahan', paper: 'none', align: 'center', heroIndex: 4 },

      { id: 'im-c1-1', section: 'chorus1', start: 64.56, end: 66.5, text: 'Hum bhi apne shehzaade hain', paper: 'ink', align: 'left', heroIndex: 3 },
      { id: 'im-c1-2', section: 'chorus1', start: 66.5, end: 69.62, text: 'Humein khwaab waab nahi aate hain', paper: 'none', align: 'right', heroIndex: 1 },
      { id: 'im-c1-3', section: 'chorus1', start: 69.62, end: 71.24, text: 'Hum bhul gaye hai sara kuch', paper: 'none', align: 'left', accentIndex: 1 },
      { id: 'im-c1-4', section: 'chorus1', start: 71.24, end: 77.28, text: 'Ab yahin humari baatein hai', paper: 'ink', align: 'center', heroIndex: 3 },
      { id: 'im-c1-5', section: 'chorus1', start: 77.28, end: 79.32, text: 'Ab bharne lage zakham hain', paper: 'none', align: 'center', heroIndex: 3 },
      { id: 'im-c1-6', section: 'chorus1', start: 79.32, end: 81.0, text: 'Aur zinda yeh kalam hai', paper: 'none', align: 'right', heroIndex: 3 },
      { id: 'im-c1-7', section: 'chorus1', start: 81.0, end: 86.32, text: 'Aur likhne wale hum hain haan ji haan', paper: 'ink', align: 'center', heroIndex: 3 },
      { id: 'im-c1-8', section: 'chorus1', start: 86.32, end: 88.08, text: 'Har koi ab sanam hai', paper: 'none', align: 'left', heroIndex: 3 },
      { id: 'im-c1-9', section: 'chorus1', start: 88.08, end: 89.58, text: 'Aur dard bhi thode kam hain', paper: 'none', align: 'right', accentIndex: 1 },
      { id: 'im-c1-10', section: 'chorus1', start: 89.58, end: 94.28, text: 'Ab rotey nahin hum hai haan ji haan', paper: 'ink', align: 'center', heroIndex: 1 },

      { id: 'im-int', section: 'interlude1', start: 94.28, end: 113.19, text: 'Hmmm... hmmm... hmmm...', paper: 'none', align: 'center', heroIndex: 1, note: 'Candlelight humming interlude' },

      { id: 'im-v2-1', section: 'verse2', start: 113.19, end: 116.35, text: 'Ab mann ye mauj mein rehta hai', paper: 'none', align: 'left', heroIndex: 3 },
      { id: 'im-v2-2', section: 'verse2', start: 116.35, end: 119.35, text: 'Tujhe dekhne ki ab aadat nahi', paper: 'none', align: 'right', heroIndex: 4 },
      { id: 'im-v2-3', section: 'verse2', start: 119.35, end: 121.25, text: 'Koi humein ghamzada kar jaye', paper: 'none', align: 'left', heroIndex: 2 },
      { id: 'im-v2-4', section: 'verse2', start: 121.25, end: 123.05, text: 'Duniya mein aisi aafat nahi', paper: 'none', align: 'right', heroIndex: 3 },
      { id: 'im-v2-5', section: 'verse2', start: 123.05, end: 126.51, text: 'Ye jhumke kangan kajal gajra', paper: 'none', align: 'center', heroIndex: 1 },
      { id: 'im-v2-6', section: 'verse2', start: 126.51, end: 127.73, text: 'Rahe mere kisi kaam ke nahi', paper: 'none', align: 'left', accentIndex: 3 },
      { id: 'im-v2-7', section: 'verse2', start: 127.73, end: 130.81, text: 'Main phool dekh ke hi khush hoon', paper: 'none', align: 'right', heroIndex: 1 },
      { id: 'im-v2-8', section: 'verse2', start: 130.81, end: 135.11, text: 'Kisi noor ki mujhko chahat nahin', paper: 'none', align: 'center', heroIndex: 1 },
      { id: 'im-v2-9', section: 'verse2', start: 135.11, end: 138.25, text: 'Hum nahi ab tere mohtaj hai', paper: 'ink', align: 'left', heroIndex: 4 },
      { id: 'im-v2-10', section: 'verse2', start: 138.25, end: 141.45, text: 'Tanha hum nahi zamana yeh sath hai', paper: 'ink', align: 'right', heroIndex: 3 },

      { id: 'im-b-1', section: 'bridge', start: 141.45, end: 145.03, text: 'Vo leke aaye the maikhana', paper: 'none', align: 'left', heroIndex: 4 },
      { id: 'im-b-2', section: 'bridge', start: 145.03, end: 147.85, text: 'Karne humein madhosh yahan', paper: 'none', align: 'right', heroIndex: 2 },
      { id: 'im-b-3', section: 'bridge', start: 147.85, end: 149.17, text: 'Dekh ke haath mein shama mere', paper: 'none', align: 'center', heroIndex: 4 },
      { id: 'im-b-4', section: 'bridge', start: 149.17, end: 152.69, text: 'Woh laut gaye phir jaane kahan', paper: 'none', align: 'left', accentIndex: 1 },
      { id: 'im-b-5', section: 'bridge', start: 152.69, end: 155.07, text: 'Vo leke aaye the paimana', paper: 'none', align: 'right', heroIndex: 4 },
      { id: 'im-b-6', section: 'bridge', start: 155.07, end: 157.45, text: 'Naapne mere dard yahan', paper: 'none', align: 'left', heroIndex: 2 },
      { id: 'im-b-7', section: 'bridge', start: 157.45, end: 160.63, text: 'Dekh ke mujhko hasta hua woh laut gaye', paper: 'ink', align: 'center', heroIndex: 3 },
      { id: 'im-b-8', section: 'bridge', start: 160.63, end: 164.19, text: 'Hum bhi apne shehzaade hain', paper: 'none', align: 'left', heroIndex: 3 },
      { id: 'im-b-9', section: 'bridge', start: 164.19, end: 165.71, text: 'Humein khwaab waab nahi aate hain', paper: 'none', align: 'right', heroIndex: 1 },
      { id: 'im-b-10', section: 'bridge', start: 165.71, end: 169.21, text: 'Hum bhul gaye hai sara kuch', paper: 'none', align: 'left', accentIndex: 1 },
      { id: 'im-b-11', section: 'bridge', start: 169.21, end: 173.29, text: 'Ab yahi humari baatein hain', paper: 'ink', align: 'center', heroIndex: 2 },

      { id: 'im-o-1', section: 'outro', start: 173.29, end: 175.11, text: 'Ab bharne lage zakham hain', paper: 'none', align: 'center', heroIndex: 3 },
      { id: 'im-o-2', section: 'outro', start: 175.11, end: 176.89, text: 'Aur zinda yeh kalam hai', paper: 'none', align: 'right', heroIndex: 3 },
      { id: 'im-o-3', section: 'outro', start: 176.89, end: 181.31, text: 'Aur likhne wale hum hain haan ji haan', paper: 'ink', align: 'center', heroIndex: 3 },
      { id: 'im-o-4', section: 'outro', start: 181.31, end: 185.23, text: 'Har koi ab sanam hai', paper: 'none', align: 'left', heroIndex: 3 },
      { id: 'im-o-5', section: 'outro', start: 185.23, end: 186.87, text: 'Aur dard bhi thode kam hain', paper: 'none', align: 'right', accentIndex: 1 },
      { id: 'im-o-6', section: 'outro', start: 186.87, end: 191.35, text: 'Ab rotey nahin hum hai haan ji haan', paper: 'ink', align: 'center', heroIndex: 1 },
      { id: 'end-0', section: 'outro', start: 191.35, end: 244.392, text: 'Oooooo... oooooo...', paper: 'none', align: 'center', heroIndex: 0, note: 'I Met Her Again · Maan Panu' },
    ],
    'latin',
    210
  ),
};

/**
 * 2. Alfaaz — Hamza Malik x Zain Zohaib
 * Real SRT cues: Alfaaz_Hamza_Malik_x_Zain_Zohaib_Official_Visualiser_-_Hamza_Malik_1ba215d1.srt
 */
export const ALFAAZ_SONG: SongConfig = {
  id: 'alfaaz',
  title: 'Alfaaz',
  artist: 'Hamza Malik × Zain Zohaib',
  subtitle: 'Rose Dusk & Golden Parchment · Hinglish & Punjabi',
  audioSrc:
    '/assets/aistudio/Alfaaz__Hamza_Malik_x_Zain_Zohaib__Official_Visualiser_-_Hamza_Malik_f747df45.mp3',
  srtSrc:
    '/assets/aistudio/Alfaaz_Hamza_Malik_x_Zain_Zohaib_Official_Visualiser_-_Hamza_Malik_1ba215d1.srt',
  duration: 185.088,
  theme: {
    id: 'rose-dusk',
    script: 'latin',
    scriptLabel: 'Hinglish',
    fontFamily: '"Sofia Sans Extra Condensed", "Inter Tight", sans-serif',
    accent: '#d7192f',
    accentSoft: 'rgba(215, 25, 47, 0.16)',
    accentOnDark: '#fff4e2',
    cardStyle: 'parchment',
    backdropMode: 'rose-dusk',
    motionPreset: 'waltz',
    motionScale: 0.94,
    tiltScale: 0.9,
    swatch: ['#d7192f', '#1d5fb0', '#1f7a3a'],
    tagline: 'Multi-color runway shifts: crimson, cobalt, emerald & gold',
  },
  skyKeyframes: [
    { p: 0.0, stops: ['#d7192f', '#c21629', '#ad1224', '#8e0e1e'], ink: '#fff4e2', star: 0, glow: 0.2, tint: 0 },
    { p: 0.18, stops: ['#5a2a70', '#4d2262', '#3f1b52', '#311442'], ink: '#fff4e2', star: 0, glow: 0.2, tint: 0 },
    { p: 0.36, stops: ['#1d5fb0', '#195096', '#15427d', '#113464'], ink: '#fff4e2', star: 0, glow: 0.2, tint: 0 },
    { p: 0.54, stops: ['#f28c1b', '#df7b14', '#c9690e', '#ad570b'], ink: '#1a120a', star: 0, glow: 0.2, tint: 0 },
    { p: 0.72, stops: ['#1f7a3a', '#196630', '#145327', '#0f411e'], ink: '#fff4e2', star: 0, glow: 0.2, tint: 0 },
    { p: 0.88, stops: ['#c98a3d', '#b57830', '#9f6626', '#86541e'], ink: '#fff6e8', star: 0, glow: 0.2, tint: 0 },
    { p: 1.0, stops: ['#d45c7a', '#be4a68', '#a63956', '#882b44'], ink: '#fff5f2', star: 0, glow: 0.2, tint: 0 },
  ],
  sections: [
    { id: 'intro', label: 'Intro', start: 0, end: 10.7, mood: 'Rose dusk' },
    { id: 'verse1', label: 'Verse 1', start: 10.7, end: 36.4, mood: 'Badal gaye' },
    { id: 'chorus1', label: 'Chorus', start: 36.4, end: 71.64, mood: 'Alfaaz hi nahi' },
    { id: 'verse2', label: 'Punjabi', start: 71.64, end: 108.9, mood: 'Taareyan ton sohna' },
    { id: 'bridge', label: 'Bridge', start: 108.9, end: 133.94, mood: 'Gallan do hi ne' },
    { id: 'outro', label: 'Finale', start: 133.94, end: 185.088, mood: 'Khayal hai bada' },
  ],
  navChapters: [
    { id: 'intro', label: 'Intro', start: 0 },
    { id: 'verse1', label: 'Verse 1', start: 10.7 },
    { id: 'chorus1', label: 'Chorus', start: 36.4 },
    { id: 'verse2', label: 'Punjabi', start: 71.64 },
    { id: 'bridge', label: 'Bridge', start: 108.9 },
    { id: 'outro', label: 'Finale', start: 133.94 },
  ],
  lines: buildLines(
    [
      { id: 'af-0', section: 'intro', start: 0, end: 10.7, text: 'Alfaaz', paper: 'paper', align: 'center', heroIndex: 0, note: 'Hamza Malik × Zain Zohaib · Rose dusk petal waltz' },
      { id: 'af-v1-1', section: 'verse1', start: 10.7, end: 17.98, text: 'Pata ni chala, hum badal gaye', paper: 'paper', align: 'left', heroIndex: 4 },
      { id: 'af-v1-2', section: 'verse1', start: 17.98, end: 26.7, text: 'Karein ab kya hum, ishq mein phisal gaye', paper: 'lilac', align: 'right', heroIndex: 4 },
      { id: 'af-v1-3', section: 'verse1', start: 26.7, end: 30.0, text: 'Tere deedar se pehle', paper: 'paper', align: 'left', heroIndex: 1 },
      { id: 'af-v1-4', section: 'verse1', start: 30.0, end: 36.4, text: 'Hum jaise toh dil lagane se darte the', paper: 'paper', align: 'center', heroIndex: 3 },

      { id: 'af-c1-1', section: 'chorus1', start: 36.4, end: 38.08, text: 'Kaisa lag raha hai ab wo', paper: 'none', align: 'left', accentIndex: 0 },
      { id: 'af-c1-2', section: 'chorus1', start: 38.08, end: 40.22, text: 'Dekha hai kisi ne usko', paper: 'none', align: 'right', heroIndex: 4 },
      { id: 'af-c1-3', section: 'chorus1', start: 40.22, end: 42.98, text: 'Mera bhi usay batana', paper: 'paper', align: 'left', accentIndex: 3 },
      { id: 'af-c1-4', section: 'chorus1', start: 42.98, end: 48.84, text: 'Wo bhoole na', paper: 'verm', align: 'center', heroIndex: 1 },
      { id: 'af-c1-5', section: 'chorus1', start: 48.84, end: 51.96, text: 'Unki tareef mein kahein kya', paper: 'paper', align: 'left', heroIndex: 1 },
      { id: 'af-c1-6', section: 'chorus1', start: 51.96, end: 54.58, text: 'Alfaaz hi nahi hain', paper: 'verm', align: 'center', heroIndex: 0 },
      { id: 'af-c1-7', section: 'chorus1', start: 54.58, end: 60.8, text: 'Jo kuch mera hai sab kuch unka', paper: 'paper', align: 'right', heroIndex: 6 },
      { id: 'af-c1-8', section: 'chorus1', start: 60.8, end: 63.38, text: 'Unse zyada kasam se humko', paper: 'none', align: 'left', accentIndex: 1 },
      { id: 'af-c1-9', section: 'chorus1', start: 63.38, end: 66.44, text: 'Koi khaas hi nahi hai', paper: 'paper', align: 'right', heroIndex: 1 },
      { id: 'af-c1-10', section: 'chorus1', start: 66.44, end: 71.64, text: 'Khayal hai bada unka', paper: 'verm', align: 'center', heroIndex: 0 },

      { id: 'af-v2-1', section: 'verse2', start: 71.64, end: 78.14, text: 'Akkhiyan de samne tu baitha rawein der tak', paper: 'ink', align: 'left', heroIndex: 0 },
      { id: 'af-v2-2', section: 'verse2', start: 78.14, end: 85.02, text: 'Wekhan tainu raat sari chadhdi sawer tak', paper: 'none', align: 'right', heroIndex: 2 },
      { id: 'af-v2-3', section: 'verse2', start: 85.02, end: 90.96, text: 'Baagan vichon main te tode tere layi gulab ve', paper: 'paper', align: 'left', heroIndex: 7 },
      { id: 'af-v2-4', section: 'verse2', start: 90.96, end: 96.04, text: 'Main te bas kehnda rehnda aap janab ve', paper: 'none', align: 'right', heroIndex: 6 },
      { id: 'af-v2-5', section: 'verse2', start: 96.04, end: 98.14, text: 'Tu te taareyan ton vi sohna ae', paper: 'verm', align: 'center', heroIndex: 2 },
      { id: 'af-v2-6', section: 'verse2', start: 98.14, end: 102.04, text: 'Tere varga koi na hona ae', paper: 'paper', align: 'left', heroIndex: 1 },
      { id: 'af-v2-7', section: 'verse2', start: 102.04, end: 104.06, text: 'Tu te taareyan ton vi sohna ae', paper: 'verm', align: 'center', heroIndex: 5 },
      { id: 'af-v2-8', section: 'verse2', start: 104.06, end: 108.9, text: 'Tere varga koi na hona ae', paper: 'paper', align: 'right', accentIndex: 4 },

      { id: 'af-b-1', section: 'bridge', start: 108.9, end: 113.86, text: 'Jinna aanda si mainu pyar karna ji, main te tere naal kar leya ae', paper: 'ink', align: 'center', heroIndex: 3 },
      { id: 'af-b-2', section: 'bridge', start: 113.86, end: 119.5, text: 'Main te chum lawan ohna raawan nu jithon ik wari kadi langheya tu', paper: 'none', align: 'left', heroIndex: 5 },
      { id: 'af-b-3', section: 'bridge', start: 119.5, end: 122.82, text: 'Gallan do hi ne, hor koi vi nahi', paper: 'paper', align: 'right', heroIndex: 0 },
      { id: 'af-b-4', section: 'bridge', start: 122.82, end: 125.52, text: 'Ya te tu e ae, ya te koi nahi', paper: 'verm', align: 'center', heroIndex: 2 },
      { id: 'af-b-5', section: 'bridge', start: 125.52, end: 133.94, text: 'Meri vi gal tu sun lai na', paper: 'none', align: 'center', heroIndex: 4 },

      { id: 'af-o-1', section: 'outro', start: 133.94, end: 136.98, text: 'Unki tareef mein kahein kya', paper: 'ink', align: 'left', heroIndex: 1 },
      { id: 'af-o-2', section: 'outro', start: 136.98, end: 139.4, text: 'Alfaaz hi nahi hain', paper: 'verm', align: 'center', heroIndex: 0 },
      { id: 'af-o-3', section: 'outro', start: 139.4, end: 145.82, text: 'Jo kuch mera hai sab kuch unka', paper: 'none', align: 'right', heroIndex: 6 },
      { id: 'af-o-4', section: 'outro', start: 145.82, end: 151.98, text: 'Unse zyada kasam se humko koi khaas hi nahi hai', paper: 'ink', align: 'left', heroIndex: 6 },
      { id: 'af-o-5', section: 'outro', start: 151.98, end: 156.84, text: 'Khayal hai bada unka', paper: 'none', align: 'center', heroIndex: 0 },
      { id: 'af-o-6', section: 'outro', start: 156.84, end: 162.56, text: 'Unki tareef mein kahein kya, alfaaz hi nahi hain', paper: 'verm', align: 'center', heroIndex: 5 },
      { id: 'af-o-7', section: 'outro', start: 162.56, end: 168.74, text: 'Jo kuch mera hai sab kuch unka', paper: 'none', align: 'right', heroIndex: 6 },
      { id: 'af-o-8', section: 'outro', start: 168.74, end: 174.56, text: 'Unse zyada kasam se humko koi khaas hi nahi hai', paper: 'ink', align: 'left', heroIndex: 6 },
      { id: 'af-o-9', section: 'outro', start: 174.56, end: 178.14, text: 'Khayal hai bada unka', paper: 'verm', align: 'center', heroIndex: 0 },
      { id: 'end-0', section: 'outro', start: 178.14, end: 185.088, text: 'Alfaaz · Forever', paper: 'none', align: 'center', heroIndex: 0, note: 'Hamza Malik × Zain Zohaib' },
    ],
    'latin',
    310
  ),
};

/**
 * 3. Barsaat — Banjaare
 * Real SRT cues: Barsaat_-_Banjaare__Official_Video__-_Banjaare_68c5aaf1.srt
 */
export const BARSAAT_SONG: SongConfig = {
  id: 'barsaat',
  title: 'Barsaat',
  artist: 'Banjaare',
  subtitle: 'Monsoon Storm & Rain Ripples · Haryanvi Hinglish',
  audioSrc:
    '/assets/aistudio/Barsaat_-_Banjaare__Official_Video__-_Banjaare_45aab9bd.mp3',
  srtSrc:
    '/assets/aistudio/Barsaat_-_Banjaare__Official_Video__-_Banjaare_68c5aaf1.srt',
  duration: 185.376,
  theme: {
    id: 'monsoon-slate',
    script: 'latin',
    scriptLabel: 'Hinglish',
    fontFamily: '"Urbanist", "Scory Serif", system-ui, sans-serif',
    accent: '#4cd8f8',
    accentSoft: 'rgba(76, 216, 248, 0.16)',
    accentOnDark: '#82ebff',
    cardStyle: 'glass-rain',
    backdropMode: 'monsoon-slate',
    motionPreset: 'storm',
    motionScale: 1.04,
    tiltScale: 0.65,
    swatch: ['#071e30', '#5838a8', '#4cd8f8'],
    tagline: 'Bioluminescent jellyfish, shifting aurora & deep glow',
  },
  skyKeyframes: [
    { p: 0.0, stops: ['#040916', '#061529', '#0a2540', '#103656'], ink: '#eefaff', star: 0.6, glow: 0.2, tint: 0.04 },
    { p: 0.28, stops: ['#051a24', '#082c3a', '#0c4352', '#135c68'], ink: '#ebfcff', star: 0.55, glow: 0.2, tint: 0.04 },
    { p: 0.56, stops: ['#100a28', '#1c1242', '#2c1c60', '#3d2878'], ink: '#f4eeff', star: 0.7, glow: 0.2, tint: 0.05 },
    { p: 0.82, stops: ['#061f1e', '#0b3532', '#124e48', '#1c685e'], ink: '#eafff9', star: 0.6, glow: 0.2, tint: 0.04 },
    { p: 1.0, stops: ['#050b18', '#0a1830', '#13284a', '#1f3b66'], ink: '#eff7ff', star: 0.72, glow: 0.2, tint: 0.05 },
  ],
  sections: [
    { id: 'intro', label: 'Storm', start: 0, end: 30.6, mood: 'Monsoon clouds' },
    { id: 'chorus1', label: 'Chorus', start: 30.6, end: 53.6, mood: 'Tanne meri yaad' },
    { id: 'interlude1', label: 'Rain', start: 53.6, end: 69.84, mood: 'Flute & thunder' },
    { id: 'verse1', label: 'Verse 1', start: 69.84, end: 91.26, mood: 'Jab barsaat aavegi' },
    { id: 'chorus2', label: 'Chorus 2', start: 91.26, end: 111.34, mood: 'Kaun mere jisa' },
    { id: 'verse2', label: 'Verse 2', start: 111.34, end: 147.98, mood: 'Sapne sajaye' },
    { id: 'outro', label: 'Outro', start: 147.98, end: 185.376, mood: 'Banjara in rain' },
  ],
  navChapters: [
    { id: 'intro', label: 'Storm', start: 0 },
    { id: 'chorus1', label: 'Chorus', start: 30.6 },
    { id: 'verse1', label: 'Verse 1', start: 69.84 },
    { id: 'chorus2', label: 'Chorus 2', start: 91.26 },
    { id: 'verse2', label: 'Verse 2', start: 111.34 },
    { id: 'outro', label: 'Outro', start: 147.98 },
  ],
  lines: buildLines(
    [
      { id: 'br-0', section: 'intro', start: 0, end: 10.2, text: 'Barsaat', paper: 'none', align: 'center', heroIndex: 0, note: 'Banjaare · Heavy monsoon rain & glass-slate lyrics' },
      { id: 'br-i1', section: 'intro', start: 10.2, end: 15.8, text: 'Chhod ke nai chaal padya tu', paper: 'ink', align: 'left', heroIndex: 0 },
      { id: 'br-i2', section: 'intro', start: 15.8, end: 21.0, text: 'Tod ke nai chaal padya tu', paper: 'ink', align: 'right', heroIndex: 0 },
      { id: 'br-i3', section: 'intro', start: 21.0, end: 25.8, text: 'Ban kaali raat chhaavegi', paper: 'none', align: 'left', heroIndex: 2 },
      { id: 'br-i4', section: 'intro', start: 25.8, end: 30.6, text: 'Tanne meri yaad aavegi', paper: 'ink', align: 'center', heroIndex: 2 },

      { id: 'br-c1-1', section: 'chorus1', start: 30.6, end: 33.76, text: 'Kaun mere jisa chaavegi', paper: 'ink', align: 'center', heroIndex: 3 },
      { id: 'br-c1-2', section: 'chorus1', start: 33.76, end: 38.78, text: 'Chhod ke nai chaal padya tu', paper: 'none', align: 'left', heroIndex: 0 },
      { id: 'br-c1-3', section: 'chorus1', start: 38.78, end: 41.84, text: 'Tanne meri yaad aavegi', paper: 'ink', align: 'right', heroIndex: 2 },
      { id: 'br-c1-4', section: 'chorus1', start: 41.84, end: 45.4, text: 'Ke tanne meri yaad aavegi', paper: 'none', align: 'left', accentIndex: 3 },
      { id: 'br-c1-5', section: 'chorus1', start: 45.4, end: 48.96, text: 'Tanne meri yaad aavegi', paper: 'ink', align: 'center', heroIndex: 2 },
      { id: 'br-c1-6', section: 'chorus1', start: 48.96, end: 50.16, text: 'Chhod ke nai chaal padya tu', paper: 'none', align: 'left', heroIndex: 3 },
      { id: 'br-c1-7', section: 'chorus1', start: 50.16, end: 53.6, text: 'Tanne meri yaad aavegi', paper: 'ink', align: 'right', heroIndex: 3 },

      { id: 'br-int1', section: 'interlude1', start: 53.6, end: 69.84, text: 'Baras ja... monsoon flute', paper: 'none', align: 'center', heroIndex: 0, note: 'Rain pours down in the instrumental break' },

      { id: 'br-v1-1', section: 'verse1', start: 69.84, end: 72.86, text: 'Tu manne maar jaanda re', paper: 'ink', align: 'left', heroIndex: 2 },
      { id: 'br-v1-2', section: 'verse1', start: 72.86, end: 74.7, text: 'Nu tu manne chhod ke gaya', paper: 'none', align: 'right', heroIndex: 3 },
      { id: 'br-v1-3', section: 'verse1', start: 74.7, end: 78.34, text: 'Aansoo mere rukte nahi', paper: 'ink', align: 'left', heroIndex: 0 },
      { id: 'br-v1-4', section: 'verse1', start: 78.34, end: 81.58, text: 'Issa dil tod ke gaya', paper: 'none', align: 'right', heroIndex: 2 },
      { id: 'br-v1-5', section: 'verse1', start: 81.58, end: 86.6, text: 'Main khul ke na roya karungi', paper: 'ink', align: 'center', heroIndex: 4 },
      { id: 'br-v1-6', section: 'verse1', start: 86.6, end: 91.26, text: 'Jab barsaat aavegi', paper: 'ink', align: 'center', heroIndex: 1 },

      { id: 'br-c2-1', section: 'chorus2', start: 91.26, end: 95.96, text: 'Chhod ke nai chaal padya tu, tanne meri yaad aavegi', paper: 'none', align: 'left', heroIndex: 8 },
      { id: 'br-c2-2', section: 'chorus2', start: 95.96, end: 98.72, text: 'Ke pyaar isa milna nahi', paper: 'ink', align: 'right', heroIndex: 1 },
      { id: 'br-c2-3', section: 'chorus2', start: 98.72, end: 105.62, text: 'Kaun mere jisa chaavegi', paper: 'none', align: 'center', heroIndex: 3 },
      { id: 'br-c2-4', section: 'chorus2', start: 105.62, end: 111.34, text: 'Chhod ke nai chaal padya tu, tanne meri yaad aavegi', paper: 'ink', align: 'center', heroIndex: 0 },

      { id: 'br-v2-1', section: 'verse2', start: 111.34, end: 114.8, text: 'Sapne sajaye jaante na', paper: 'ink', align: 'left', heroIndex: 0 },
      { id: 'br-v2-2', section: 'verse2', start: 114.8, end: 118.68, text: 'Apne bhulaye jaante na', paper: 'none', align: 'right', heroIndex: 0 },
      { id: 'br-v2-3', section: 'verse2', start: 118.68, end: 120.66, text: 'Ek baar chhod gaye jo', paper: 'ink', align: 'left', heroIndex: 2 },
      { id: 'br-v2-4', section: 'verse2', start: 120.66, end: 126.74, text: 'Mud ke dobara aante na', paper: 'none', align: 'right', heroIndex: 2 },
      { id: 'br-v2-5', section: 'verse2', start: 126.74, end: 130.3, text: 'Ke sapne sajaye jaante na', paper: 'ink', align: 'left', heroIndex: 1 },
      { id: 'br-v2-6', section: 'verse2', start: 130.3, end: 133.64, text: 'Apne bhulaye jaante na', paper: 'none', align: 'right', heroIndex: 1 },
      { id: 'br-v2-7', section: 'verse2', start: 133.64, end: 138.8, text: 'Ek baar chhod gaye jo mud ke dobara aante na', paper: 'ink', align: 'center', heroIndex: 6 },
      { id: 'br-v2-8', section: 'verse2', start: 138.8, end: 144.56, text: 'Main teri hi thi, teri rahun', paper: 'none', align: 'left', heroIndex: 4 },
      { id: 'br-v2-9', section: 'verse2', start: 144.56, end: 147.98, text: 'Jab tak saans aavegi', paper: 'ink', align: 'center', heroIndex: 2 },

      { id: 'br-o-1', section: 'outro', start: 147.98, end: 155.22, text: 'Chhod ke nai chaal padya tu, tanne meri yaad aavegi', paper: 'none', align: 'center', heroIndex: 8 },
      { id: 'br-o-2', section: 'outro', start: 155.22, end: 167.46, text: 'Barsaat... silence after thunder', paper: 'none', align: 'center', heroIndex: 0, note: 'Quiet rain interlude' },
      { id: 'br-o-3', section: 'outro', start: 167.46, end: 174.7, text: 'Tujh darr bairaagi reh-reh jaante, pyaar tha re tu', paper: 'ink', align: 'left', heroIndex: 2 },
      { id: 'br-o-4', section: 'outro', start: 174.7, end: 182.42, text: 'Bas chhod ke gaya, kaisa banjara tha re tu', paper: 'ink', align: 'center', heroIndex: 5 },
      { id: 'end-0', section: 'outro', start: 182.42, end: 185.376, text: 'Barsaat · Banjaare', paper: 'none', align: 'center', heroIndex: 0, note: 'Scroll up to reverse the storm' },
    ],
    'latin',
    410
  ),
};

/**
 * 4. Arz Kiya Hai — Anuv Jain × Lost Stories (Coke Studio Bharat)
 * Real SRT cues: Anuv_Jain_X_Lost_Stories_-_Arz_Kiya_Hai...srt
 */
export const ARZ_KIYA_HAI_SONG: SongConfig = {
  id: 'arz-kiya-hai',
  title: 'Arz Kiya Hai',
  artist: 'Anuv Jain × Lost Stories',
  subtitle: 'Mushaira Lanterns & Letterpress · Hinglish',
  audioSrc:
    '/assets/aistudio/Anuv_Jain_X_Lost_Stories_-_Arz_Kiya_Hai__Official_Video___Coke_Studio_Bharat_-_Coke_Studio_India_c45f60ec.mp3',
  srtSrc:
    '/assets/aistudio/Anuv_Jain_X_Lost_Stories_-_Arz_Kiya_Hai__Official_Video__Coke_Studio_Bharat_-_Coke_Studio_India_aabf0478.srt',
  duration: 305.16,
  theme: {
    id: 'mehfil-amber',
    script: 'latin',
    scriptLabel: 'Hinglish',
    fontFamily: '"Inter Tight", system-ui, sans-serif',
    accent: '#1b52d2',
    accentSoft: 'rgba(27, 82, 210, 0.14)',
    accentOnDark: '#a6ccff',
    cardStyle: 'ghazal',
    backdropMode: 'mehfil-amber',
    motionPreset: 'letterpress',
    motionScale: 0.72,
    tiltScale: 0.25,
    swatch: ['#f1f0ec', '#1b52d2', '#14141a'],
    tagline: 'Editorial dot matrix shifting off-white, cobalt & ink',
  },
  skyKeyframes: [
    { p: 0.0, stops: ['#f1f0ec', '#eeede8', '#eae9e3', '#e5e3dc'], ink: '#121216', star: 0, glow: 0, tint: 0 },
    { p: 0.28, stops: ['#1b52d2', '#1849be', '#1540a8', '#123691'], ink: '#f4f8ff', star: 0, glow: 0, tint: 0 },
    { p: 0.56, stops: ['#e6e4dc', '#e1dfd6', '#dad8cf', '#d3d0c6'], ink: '#121216', star: 0, glow: 0, tint: 0 },
    { p: 0.82, stops: ['#14141a', '#181820', '#1d1d26', '#23232e'], ink: '#f4f3ee', star: 0, glow: 0, tint: 0 },
    { p: 1.0, stops: ['#f4f1e8', '#efece2', '#e9e5da', '#e2ddd0'], ink: '#121216', star: 0, glow: 0, tint: 0 },
  ],
  sections: [
    { id: 'intro', label: 'Mehfil', start: 0, end: 39.84, mood: 'Lamp-lit preface' },
    { id: 'verse1', label: 'Verse 1', start: 39.84, end: 59.52, mood: 'Kaayar jo the' },
    { id: 'chorus1', label: 'Chorus', start: 59.52, end: 79.42, mood: 'Arz kiya hai' },
    { id: 'verse2', label: 'Verse 2', start: 79.42, end: 126.86, mood: 'Gulaab aur toofaan' },
    { id: 'chorus2', label: 'Chorus 2', start: 126.86, end: 156.33, mood: 'Haathon mein' },
    { id: 'interlude1', label: 'Qawwali', start: 156.33, end: 195.69, mood: 'Golden lantern break' },
    { id: 'bridge', label: 'Bridge', start: 195.69, end: 252.41, mood: 'Na Mirza na Meer' },
    { id: 'outro', label: 'Finale', start: 252.41, end: 305.16, mood: 'Shayar bana hoon' },
  ],
  navChapters: [
    { id: 'intro', label: 'Mehfil', start: 0 },
    { id: 'verse1', label: 'Verse 1', start: 39.84 },
    { id: 'chorus1', label: 'Chorus', start: 59.52 },
    { id: 'verse2', label: 'Verse 2', start: 79.42 },
    { id: 'bridge', label: 'Bridge', start: 195.69 },
    { id: 'outro', label: 'Finale', start: 252.41 },
  ],
  lines: buildLines(
    [
      { id: 'az-0', section: 'intro', start: 0, end: 39.84, text: 'Arz Kiya Hai', paper: 'none', align: 'center', heroIndex: 0, note: 'Anuv Jain × Lost Stories · Coke Studio Bharat · Press play for the lantern mehfil' },

      { id: 'az-v1-1', section: 'verse1', start: 39.84, end: 42.8, text: 'Kaayar jo the, vo shayar bane', paper: 'ink', align: 'center', heroIndex: 4 },
      { id: 'az-v1-2', section: 'verse1', start: 42.8, end: 49.14, text: 'Ab kya-kya karein ye ishq mein', paper: 'none', align: 'center', heroIndex: 4 },
      { id: 'az-v1-3', section: 'verse1', start: 49.14, end: 54.66, text: 'Na kehte the kuch jo, lage khoj mein', paper: 'ink', align: 'center', heroIndex: 6 },
      { id: 'az-v1-4', section: 'verse1', start: 54.66, end: 59.52, text: 'Kya lafz chunein, naye aashiq ye', paper: 'none', align: 'center', heroIndex: 1 },

      { id: 'az-c1-1', section: 'chorus1', start: 59.52, end: 62.28, text: 'Ishq mein tere hain Faiz bane', paper: 'ink', align: 'center', heroIndex: 4 },
      { id: 'az-c1-2', section: 'chorus1', start: 62.28, end: 66.74, text: 'Arz kiya hai', paper: 'verm', align: 'center', heroIndex: 0 },
      { id: 'az-c1-3', section: 'chorus1', start: 66.74, end: 70.82, text: 'Humne bhi likha kuch tere baare mein hai', paper: 'none', align: 'center', heroIndex: 3 },
      { id: 'az-c1-4', section: 'chorus1', start: 70.82, end: 79.42, text: 'Aise tu lage ke gulaab hai', paper: 'ink', align: 'center', heroIndex: 4 },

      { id: 'az-v2-1', section: 'verse2', start: 79.42, end: 88.86, text: 'Baagon mein dil ke khilke in fizaon mein chhaye ho, haaye', paper: 'none', align: 'center', heroIndex: 5 },
      { id: 'az-v2-2', section: 'verse2', start: 88.86, end: 94.32, text: 'Aur waise hum to tere hi ghulaam hain', paper: 'ink', align: 'center', heroIndex: 6 },
      { id: 'az-v2-3', section: 'verse2', start: 94.32, end: 107.52, text: 'Baadshah dil ke, teri baazi mein jo tu chaahe to', paper: 'none', align: 'center', heroIndex: 0 },
      { id: 'az-v2-4', section: 'verse2', start: 107.52, end: 114.3, text: 'Doobe dilon ki kya naav banun?', paper: 'ink', align: 'center', heroIndex: 4 },
      { id: 'az-v2-5', section: 'verse2', start: 114.3, end: 117.92, text: 'Main khud tair paaun na aankhon mein', paper: 'none', align: 'center', heroIndex: 5 },
      { id: 'az-v2-6', section: 'verse2', start: 117.92, end: 123.26, text: 'Shayar ki fitrat mein hi doobna', paper: 'ink', align: 'center', heroIndex: 0 },
      { id: 'az-v2-7', section: 'verse2', start: 123.26, end: 126.86, text: 'Main kya hi ladun toofaanon se', paper: 'none', align: 'center', heroIndex: 4 },

      { id: 'az-c2-1', section: 'chorus2', start: 126.86, end: 130.1, text: 'Ishq mein tere hain Faiz bane', paper: 'ink', align: 'center', heroIndex: 4 },
      { id: 'az-c2-2', section: 'chorus2', start: 130.1, end: 134.06, text: 'Arz kiya hai', paper: 'verm', align: 'center', heroIndex: 0 },
      { id: 'az-c2-3', section: 'chorus2', start: 134.06, end: 138.54, text: 'Humne bhi likha kuch tere baare mein hai', paper: 'none', align: 'center', heroIndex: 3 },
      { id: 'az-c2-4', section: 'chorus2', start: 138.54, end: 147.33, text: 'Haathon ko sambhaalein mere haathon mein', paper: 'ink', align: 'center', heroIndex: 0 },
      { id: 'az-c2-5', section: 'chorus2', start: 147.33, end: 156.33, text: 'Jab tak neend na aaye, in lakeeron mein baatein ho, haaye', paper: 'none', align: 'center', heroIndex: 6 },

      { id: 'az-int', section: 'interlude1', start: 156.33, end: 195.69, text: 'Mehfil · Sangeet viraam', paper: 'none', align: 'center', heroIndex: 0, note: 'Acoustic guitar & fairy-lantern interlude' },

      { id: 'az-b-1', section: 'bridge', start: 195.69, end: 206.06, text: 'Sab ne to sab keh diya hai', paper: 'ink', align: 'center', heroIndex: 5 },
      { id: 'az-b-2', section: 'bridge', start: 206.06, end: 217.02, text: 'Kya hi kahun jo abhi bhi ankaha hai?', paper: 'none', align: 'center', heroIndex: 6 },
      { id: 'az-b-3', section: 'bridge', start: 217.02, end: 225.88, text: 'Main, haaye, na Mirza, na Meer', paper: 'ink', align: 'center', heroIndex: 3 },
      { id: 'az-b-4', section: 'bridge', start: 225.88, end: 235.22, text: 'Na maahir, na zaahir, karun kuch naya main', paper: 'none', align: 'center', heroIndex: 1 },
      { id: 'az-b-5', section: 'bridge', start: 235.22, end: 252.41, text: 'Par jo bhi likha hai, jiya hai, haan jiya hai', paper: 'ink', align: 'center', heroIndex: 5 },

      { id: 'az-o-1', section: 'outro', start: 252.41, end: 256.47, text: 'Aise, aise, aise, kaise, waise, jaise...', paper: 'none', align: 'center', heroIndex: 0 },
      { id: 'az-o-2', section: 'outro', start: 256.47, end: 261.29, text: 'Jaise main padhun mere dil mein jo', paper: 'ink', align: 'center', heroIndex: 4 },
      { id: 'az-o-3', section: 'outro', start: 261.29, end: 264.51, text: 'Meri aankhein bhi padhein teri aankhon ko', paper: 'none', align: 'center', heroIndex: 5 },
      { id: 'az-o-4', section: 'outro', start: 264.51, end: 273.07, text: 'Kya ye mehfil mein baithein ya uthein daud jaane ko? haaye', paper: 'ink', align: 'center', heroIndex: 2 },
      { id: 'az-o-5', section: 'outro', start: 273.07, end: 279.09, text: 'Teri aankhon mein taareefon ki talaash hai', paper: 'none', align: 'center', heroIndex: 3 },
      { id: 'az-o-6', section: 'outro', start: 279.09, end: 283.27, text: 'Meri mehfil tere jaane se veeraan hai', paper: 'ink', align: 'center', heroIndex: 5 },
      { id: 'az-o-7', section: 'outro', start: 283.27, end: 292.81, text: 'Main bas shayar bana hoon, sirf tu sunne aaye to', paper: 'verm', align: 'center', heroIndex: 2 },
      { id: 'az-o-8', section: 'outro', start: 292.81, end: 298.81, text: 'Shayad shayar bana hoon, sirf tu sunne aaye to', paper: 'ink', align: 'center', heroIndex: 1 },
      { id: 'end-0', section: 'outro', start: 298.81, end: 305.16, text: 'Arz Kiya Hai', paper: 'none', align: 'center', heroIndex: 0, note: 'Anuv Jain × Lost Stories' },
    ],
    'latin',
    510
  ),
};

/**
 * 5. KALYANI — ARJN × KDS × FIFTY4 × RONN × Shreya Ghoshal
 * Real SRT cues: KALYANI__with_Shreya_Ghoshal...srt
 */
export const KALYANI_SONG: SongConfig = {
  id: 'kalyani',
  title: 'KALYANI',
  artist: 'ARJN × KDS × FIFTY4 × RONN × Shreya Ghoshal',
  subtitle: 'Kerala Backwaters & Kasavu Gold · Hinglish',
  audioSrc:
    '/assets/aistudio/KALYANI__with_Shreya_Ghoshal__OFFICIAL_MUSIC_VIDEO__ARJN__KDS__FIFTY4__RONN__SHREYA_GHOSHAL__-_MONEY_VERSE_RECORDS_75c416b8.mp3',
  srtSrc:
    '/assets/aistudio/KALYANI__with_Shreya_Ghoshal__OFFICIAL_MUSIC_VIDEO_ARJN_KDS_FIFTY4_RONN_SHREYA_GHOSHAL_-_MONEY_VERSE_RECORDS_283161bf.srt',
  duration: 287.16,
  theme: {
    id: 'kasavu-emerald',
    script: 'latin',
    scriptLabel: 'Hinglish',
    fontFamily: '"Urbanist", system-ui, sans-serif',
    accent: '#c99628',
    accentSoft: 'rgba(201, 150, 40, 0.16)',
    accentOnDark: '#f0be4a',
    cardStyle: 'kasavu',
    backdropMode: 'kasavu-emerald',
    motionPreset: 'rhythmic',
    motionScale: 0.88,
    tiltScale: 0.38,
    swatch: ['#f9f9f6', '#111316', '#0e3c32'],
    tagline: 'Light-dark studio split with giant kinetic typography',
  },
  skyKeyframes: [
    { p: 0.0, stops: ['#f9f9f6', '#f4f3ef', '#eeece6', '#e8e5dc'], ink: '#121216', star: 0, glow: 0, tint: 0 },
    { p: 0.24, stops: ['#eae6dc', '#e4dfd3', '#dcd6c8', '#d3ccb9'], ink: '#141418', star: 0, glow: 0, tint: 0 },
    { p: 0.48, stops: ['#111316', '#16191e', '#1b1f25', '#22272f'], ink: '#f6f3eb', star: 0, glow: 0, tint: 0 },
    { p: 0.72, stops: ['#0b2822', '#10372f', '#15463c', '#1b5649'], ink: '#faf4e2', star: 0, glow: 0, tint: 0 },
    { p: 0.88, stops: ['#f7f0e0', '#f1e7d2', '#e9dcc2', '#dfd0b2'], ink: '#161614', star: 0, glow: 0, tint: 0 },
    { p: 1.0, stops: ['#101614', '#161e1b', '#1d2723', '#25312c'], ink: '#faf4e2', star: 0, glow: 0, tint: 0 },
  ],
  sections: [
    { id: 'intro', label: 'Intro', start: 0, end: 44.21, mood: 'Kasavu dusk' },
    { id: 'chorus1', label: 'Kalyani', start: 44.21, end: 65.97, mood: 'Backwater chorus' },
    { id: 'verse1', label: 'Verse 1', start: 65.97, end: 82.11, mood: 'Arayile aranjaanam' },
    { id: 'verse2', label: 'Flow', start: 82.11, end: 109.55, mood: 'Afro thaalam' },
    { id: 'interlude1', label: 'Beat', start: 109.55, end: 139.53, mood: 'Jasmine drift' },
    { id: 'bridge', label: 'Shreya', start: 139.53, end: 153.61, mood: 'Hindi verse' },
    { id: 'outro', label: 'Finale', start: 153.61, end: 287.16, mood: 'Teri Kalyani' },
  ],
  navChapters: [
    { id: 'intro', label: 'Intro', start: 0 },
    { id: 'chorus1', label: 'Kalyani', start: 44.21 },
    { id: 'verse1', label: 'Verse 1', start: 65.97 },
    { id: 'verse2', label: 'Flow', start: 82.11 },
    { id: 'bridge', label: 'Shreya', start: 139.53 },
    { id: 'outro', label: 'Finale', start: 153.61 },
  ],
  lines: buildLines(
    [
      { id: 'kl-0', section: 'intro', start: 0, end: 44.21, text: 'Kalyani', paper: 'none', align: 'center', heroIndex: 0, note: 'KALYANI · ARJN × KDS × FIFTY4 × RONN × Shreya Ghoshal' },

      { id: 'kl-c1-1', section: 'chorus1', start: 44.21, end: 46.19, text: 'Adivayattil mannulla raathri', paper: 'ink', align: 'left', heroIndex: 2 },
      { id: 'kl-c1-2', section: 'chorus1', start: 46.19, end: 48.13, text: 'Ninte chiri athu kandappo', paper: 'none', align: 'right', heroIndex: 1 },
      { id: 'kl-c1-3', section: 'chorus1', start: 48.13, end: 52.07, text: 'Ayyayyo nenjiloru aadhi', paper: 'ink', align: 'center', heroIndex: 2 },
      { id: 'kl-c1-4', section: 'chorus1', start: 52.07, end: 54.23, text: 'Karimizhiyulla kalavaani', paper: 'verm', align: 'left', heroIndex: 1 },
      { id: 'kl-c1-5', section: 'chorus1', start: 54.23, end: 55.95, text: 'Kaarkoonthal kandappo kannonnu udakki', paper: 'none', align: 'right', heroIndex: 0 },
      { id: 'kl-c1-6', section: 'chorus1', start: 55.95, end: 58.45, text: 'Chirikkalle penne Kalyani', paper: 'verm', align: 'center', heroIndex: 2 },
      { id: 'kl-c1-7', section: 'chorus1', start: 58.45, end: 61.99, text: 'Ninte maarathe pulliyil enne nee kudukki', paper: 'ink', align: 'left', heroIndex: 5 },
      { id: 'kl-c1-8', section: 'chorus1', start: 61.99, end: 65.97, text: 'Ninte kannile niram kandu', paper: 'none', align: 'right', heroIndex: 2 },

      { id: 'kl-v1-1', section: 'verse1', start: 65.97, end: 69.53, text: 'Arayile aranjaanam arakkettil kidakkumbo', paper: 'ink', align: 'left', heroIndex: 1 },
      { id: 'kl-v1-2', section: 'verse1', start: 69.53, end: 74.11, text: 'Enikkente mohangal anapotti ozhukumbo', paper: 'none', align: 'right', heroIndex: 1 },
      { id: 'kl-v1-3', section: 'verse1', start: 74.11, end: 82.11, text: 'Nokkalle nee oruththi nottathin munakondu chankathu pedakkunnu', paper: 'ink', align: 'center', heroIndex: 0 },

      { id: 'kl-v2-1', section: 'verse2', start: 82.11, end: 85.73, text: 'Idiminnalaadi ninakentha pedi, aduthu nee vaadi', paper: 'none', align: 'left', heroIndex: 0 },
      { id: 'kl-v2-2', section: 'verse2', start: 85.73, end: 88.83, text: 'Kavithakal paadi arakkettu thedi', paper: 'ink', align: 'right', heroIndex: 0 },
      { id: 'kl-v2-3', section: 'verse2', start: 88.83, end: 92.69, text: 'Nin mudiyile sugandhathin raamacham thedi', paper: 'none', align: 'left', heroIndex: 3 },
      { id: 'kl-v2-4', section: 'verse2', start: 92.69, end: 95.23, text: 'Paramaananda sukhamathu thedunnu', paper: 'ink', align: 'right', heroIndex: 0 },
      { id: 'kl-v2-5', section: 'verse2', start: 95.23, end: 98.05, text: 'Mohangal kavithakalaakunnu', paper: 'none', align: 'center', heroIndex: 1 },
      { id: 'kl-v2-6', section: 'verse2', start: 98.05, end: 102.49, text: 'Ullonnu ariyaan idanenju pidaykkunnu', paper: 'ink', align: 'left', heroIndex: 2 },
      { id: 'kl-v2-7', section: 'verse2', start: 102.49, end: 105.95, text: 'Chelotha meyyulla penne alankaari', paper: 'verm', align: 'right', heroIndex: 3 },
      { id: 'kl-v2-8', section: 'verse2', start: 105.95, end: 109.55, text: 'Muttolam mudiyulla neelamizhiyulla penne nee shringaari', paper: 'ink', align: 'center', heroIndex: 5 },

      { id: 'kl-int', section: 'interlude1', start: 109.55, end: 139.53, text: 'Kasavu raathri · Jasmine interlude', paper: 'none', align: 'center', heroIndex: 0, note: 'Backwater shimmer & Afro percussion break' },

      { id: 'kl-sh-1', section: 'bridge', start: 139.53, end: 144.13, text: 'Ho itni nazdeeki bechaini ye berahami hai', paper: 'ink', align: 'center', heroIndex: 3 },
      { id: 'kl-sh-2', section: 'bridge', start: 144.13, end: 146.69, text: 'Ye rangat kaajal ki hai teri khaatir hi', paper: 'none', align: 'left', heroIndex: 2 },
      { id: 'kl-sh-3', section: 'bridge', start: 146.69, end: 151.53, text: 'To daakhil dil mein ho main gayi teri Kalyani', paper: 'verm', align: 'center', heroIndex: 8 },
      { id: 'kl-sh-4', section: 'bridge', start: 151.53, end: 153.61, text: 'Haan teri Kalyani, meri Kalyani', paper: 'ink', align: 'right', heroIndex: 2 },

      { id: 'kl-o-1', section: 'outro', start: 153.61, end: 167.28, text: 'Karimizhiyulla kalavaani, chirikkalle penne Kalyani', paper: 'verm', align: 'center', heroIndex: 4 },
      { id: 'kl-o-2', section: 'outro', start: 167.28, end: 177.09, text: 'Ninte kadakkannin munayo, sundari penne', paper: 'ink', align: 'left', heroIndex: 3 },
      { id: 'kl-o-3', section: 'outro', start: 177.09, end: 186.25, text: 'Daakhil dil mein ho main gayi teri Kalyani', paper: 'none', align: 'center', heroIndex: 7 },
      { id: 'end-0', section: 'outro', start: 186.25, end: 287.16, text: 'Kalyani · Teri Kalyani', paper: 'none', align: 'center', heroIndex: 0, note: 'ARJN × KDS × FIFTY4 × RONN × Shreya Ghoshal' },
    ],
    'latin',
    610
  ),
};
