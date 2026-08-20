import { ThemeDef } from '../types';

export const THEMES: ThemeDef[] = [
  {
    id: 'meadow',
    name: 'Sage Meadow',
    subtitle: 'Gentle Rolling Valley',
    skyTop: '#B7B7A4',
    skyBottom: '#F2F0E9',
    fogColor: '#E9E6DC',
    grassColor: 0x6B705C,
    dirtColor: 0x8F8372,
    platformSideColor: 0x5A5A40,
    accentColor: 0xCB997E,
    pipeColor: 0x6B705C,
    hazardColor: 0xB58263,
    bounceColor: 0xDDBEA9,
    ambientLight: 0xF2F0E9,
    dirLight: 0xFFFAF0,
    musicMood: 'arcade',
    sceneryType: 'clouds',
  },
  {
    id: 'desert',
    name: 'Terracotta Canyon',
    subtitle: 'Warm Clay & Sand Dunes',
    skyTop: '#DDBEA9',
    skyBottom: '#F2F0E9',
    fogColor: '#E9E6DC',
    grassColor: 0xCB997E,
    dirtColor: 0xA5836A,
    platformSideColor: 0x8C6850,
    accentColor: 0x6B705C,
    pipeColor: 0xA5A58D,
    hazardColor: 0x965A3E,
    bounceColor: 0xDDBEA9,
    ambientLight: 0xFFFAF0,
    dirLight: 0xFBF5EC,
    musicMood: 'desert',
    sceneryType: 'cacti',
  },
  {
    id: 'jungle',
    name: 'Olive Forest',
    subtitle: 'Deep Woodland Canopy',
    skyTop: '#6B705C',
    skyBottom: '#D9D6CC',
    fogColor: '#B7B7A4',
    grassColor: 0x414833,
    dirtColor: 0x655B49,
    platformSideColor: 0x33332D,
    accentColor: 0xDDBEA9,
    pipeColor: 0x6B705C,
    hazardColor: 0xCB997E,
    bounceColor: 0xB7B7A4,
    ambientLight: 0xF2F0E9,
    dirLight: 0xF7F4EB,
    musicMood: 'arcade',
    sceneryType: 'crystals',
  },
  {
    id: 'fortress',
    name: 'Stone Bastion',
    subtitle: 'Weathered Granite Fortress',
    skyTop: '#A5A58D',
    skyBottom: '#E9E6DC',
    fogColor: '#D9D6CC',
    grassColor: 0x8C8C7A,
    dirtColor: 0x5C5C50,
    platformSideColor: 0x4A4A40,
    accentColor: 0xCB997E,
    pipeColor: 0x6B705C,
    hazardColor: 0x8F583B,
    bounceColor: 0xDDBEA9,
    ambientLight: 0xF2F0E9,
    dirLight: 0xFFFAF0,
    musicMood: 'volcano',
    sceneryType: 'torches',
  },
  {
    id: 'ice',
    name: 'Misty Highlands',
    subtitle: 'High Plateau Mist',
    skyTop: '#C8D3D5',
    skyBottom: '#F2F0E9',
    fogColor: '#E2E7E8',
    grassColor: 0xB7C4C6,
    dirtColor: 0x7E8C8E,
    platformSideColor: 0x5B6B6D,
    accentColor: 0xCB997E,
    pipeColor: 0x6B705C,
    hazardColor: 0x8A6450,
    bounceColor: 0xDDBEA9,
    ambientLight: 0xF5F7F8,
    dirLight: 0xFFFFFF,
    musicMood: 'ice',
    sceneryType: 'icebergs',
  },
  {
    id: 'skyislands',
    name: 'Linen Archipelago',
    subtitle: 'Sunlit Floating Groves',
    skyTop: '#9BB1B7',
    skyBottom: '#F2F0E9',
    fogColor: '#E9E6DC',
    grassColor: 0x6B705C,
    dirtColor: 0xA5937D,
    platformSideColor: 0x5A5A40,
    accentColor: 0xCB997E,
    pipeColor: 0x8F947E,
    hazardColor: 0xB58263,
    bounceColor: 0xDDBEA9,
    ambientLight: 0xFFFAF0,
    dirLight: 0xFFFFFF,
    musicMood: 'funk',
    sceneryType: 'clouds',
  },
];

export function getThemeForLevel(levelNumber: number): ThemeDef {
  const themeIndex = (Math.floor((levelNumber - 1) / 5)) % THEMES.length;
  return THEMES[themeIndex];
}

const LEVEL_ADJECTIVES = [
  'Speedy', 'Mighty', 'Breezy', 'Cosmic', 'Turbo', 'Golden', 'Rolling', 'Wild', 'Epic', 'Bouncy',
  'Super', 'Hyper', 'Crazy', 'Glorious', 'Radiant', 'Iron', 'Thunder', 'Crystal', 'Phantom', 'Zenith'
];

const LEVEL_NOUNS = [
  'Ridge', 'Canyon', 'Bridge', 'Highway', 'Valley', 'Runway', 'Orbit', 'Canopy', 'Gauntlet', 'Pass',
  'Summit', 'Circuit', 'Chasm', 'Spiral', 'Arena', 'Pathway', 'Express', 'Plaza', 'Rampart', 'Sprint'
];

export function getProceduralLevelName(levelNumber: number, theme: ThemeDef): string {
  const adjIndex = (levelNumber * 7 + 3) % LEVEL_ADJECTIVES.length;
  const nounIndex = (levelNumber * 13 + 5) % LEVEL_NOUNS.length;
  return `${LEVEL_ADJECTIVES[adjIndex]} ${LEVEL_NOUNS[nounIndex]}`;
}
