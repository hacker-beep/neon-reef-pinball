// Neon Reef Pinball — shared constants: table geometry, physics tuning, scoring, palette.
// Everything is in table units; the renderer scales the 500x820 table to fit the window.

export const TABLE = {
  width: 500,
  height: 820,
  ballRadius: 11,
  gravity: 1500, // units per second squared; strong enough to feel weighty, weak enough to shoot ramps
  maxBallSpeed: 1750,
  substepHz: 240,
};

export const SCORE = {
  bumper: 1000,
  slingshot: 250,
  rolloverLane: 750,
  spinnerTick: 150,
  standupTarget: 2500,
  dropTarget: 5000,
  dropTargetBank: 25000,
  ramp: 15000,
  jackpot: 150000,
  skillShot: 20000,
  ballSaveBonus: 5000,
};

export const RULES = {
  ballsPerGame: 3,
  ballSaveSeconds: 14,
  maxMultiplier: 5,
  tiltWarningsBeforeTilt: 3,
  nudgeCooldownSeconds: 0.45,
};

export const PALETTE = {
  deepSea: '#04182e',
  seaFloor: '#07304a',
  reefGlow: '#0e5a6d',
  cyan: '#2ee6ff',
  teal: '#19f0c8',
  coral: '#ff5d7e',
  magenta: '#ff3df2',
  amber: '#ffc53d',
  pearl: '#f4fbff',
  ink: '#062033',
  violet: '#7b5cff',
};

export const LANE_WORD = 'REEF';
