import { SongConfig } from '../engine/syncEngine';
import {
  LYRIC_LINES as BAIRAN_LINES,
  SKY_KEYFRAMES as BAIRAN_SKY,
  SONG_META as BAIRAN_META,
  SONG_SECTIONS as BAIRAN_SECTIONS,
} from './bairanLyrics';
import {
  ALFAAZ_SONG,
  ARZ_KIYA_HAI_SONG,
  BARSAAT_SONG,
  I_MET_HER_AGAIN_SONG,
  KALYANI_SONG,
} from './extraSongs';

export const BAIRAN_SONG: SongConfig = {
  id: 'bairan',
  title: BAIRAN_META.title,
  artist: BAIRAN_META.artist,
  subtitle: BAIRAN_META.subtitle,
  audioSrc: BAIRAN_META.audioSrc,
  srtSrc:
    '/assets/aistudio/Bairan___Animated_Love_Story_Banjaare__Official_Video__fbaf52e9.srt',
  duration: BAIRAN_META.duration,
  theme: {
    id: 'bairan',
    script: 'latin',
    scriptLabel: 'Hinglish',
    fontFamily: '"Scory Serif", "Noto Serif SC", Georgia, serif',
    accent: '#ee5a2c',
    accentSoft: 'rgba(238, 90, 44, 0.14)',
    accentOnDark: '#ff7d54',
    cardStyle: 'torn',
    backdropMode: 'halftone-sky',
    motionPreset: 'kinetic',
    motionScale: 1.0,
    tiltScale: 1.0,
    swatch: ['#aebbe8', '#f8cbab', '#ee5a2c'],
    tagline: 'Dawn-to-night halftone clouds & torn paper sheets',
  },
  skyKeyframes: BAIRAN_SKY,
  sections: BAIRAN_SECTIONS,
  navChapters: [
    { id: 'intro', label: 'Intro', start: 0 },
    { id: 'verse1', label: 'Verse 1', start: 6.49 },
    { id: 'chorus1', label: 'Chorus', start: 20.63 },
    { id: 'verse2', label: 'Verse 2', start: 47.4 },
    { id: 'bridge', label: 'Bridge', start: 95.79 },
    { id: 'outro', label: 'Finale', start: 116.65 },
  ],
  lines: BAIRAN_LINES,
};

export const SONGS_CATALOG: SongConfig[] = [
  BAIRAN_SONG,
  I_MET_HER_AGAIN_SONG,
  ALFAAZ_SONG,
  BARSAAT_SONG,
  ARZ_KIYA_HAI_SONG,
  KALYANI_SONG,
];

export function findSongById(id: string | null | undefined): SongConfig {
  return SONGS_CATALOG.find((s) => s.id === id) ?? BAIRAN_SONG;
}
