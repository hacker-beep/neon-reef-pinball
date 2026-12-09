// Game state and scoring rules: REEF lanes raise the multiplier, the CORAL drop-target
// bank lights the ramp jackpot, and collecting that jackpot starts two-ball multiball.

import { RULES, SCORE } from './config.js';

export function createGame() {
  return {
    phase: 'title', // title | playing | paused | gameOver
    score: 0,
    highScore: Number(localStorage.getItem('neon-reef-high') || 0),
    ballNumber: 1,
    multiplier: 1,
    jackpotLit: false,
    multiball: false,
    ballSaveUntil: 0,
    tiltWarnings: 0,
    tilted: false,
    banner: '',
    bannerUntil: 0,
    lastEvent: 'Press Enter or tap to dive in',
    balls: [],
    particles: [],
    time: 0,
  };
}

export function award(game, basePoints, label) {
  const points = basePoints * game.multiplier;
  game.score += points;
  if (label) game.lastEvent = `${label} +${points.toLocaleString('en-US')}`;
  return points;
}

export function showBanner(game, text, seconds = 2.2) {
  game.banner = text;
  game.bannerUntil = game.time + seconds;
}

export function lightLane(game, table, lane) {
  if (lane.lit) {
    award(game, SCORE.rolloverLane, `${lane.letter} lane`);
    return;
  }
  lane.lit = true;
  award(game, SCORE.rolloverLane, `${lane.letter} lit`);
  if (table.lanes.every((l) => l.lit)) {
    table.lanes.forEach((l) => { l.lit = false; });
    if (game.multiplier < RULES.maxMultiplier) {
      game.multiplier += 1;
      showBanner(game, `REEF COMPLETE — ${game.multiplier}x MULTIPLIER`);
      game.lastEvent = `Multiplier up to ${game.multiplier}x`;
    } else {
      award(game, SCORE.dropTargetBank, 'REEF at max multiplier');
      showBanner(game, 'REEF COMPLETE — BONUS');
    }
  }
}

export function hitDropTarget(game, table, target) {
  if (target.down) return false;
  target.down = true;
  award(game, SCORE.dropTarget, `CORAL target ${target.label} down`);
  if (table.dropTargets.every((t) => t.down)) {
    award(game, SCORE.dropTargetBank, 'CORAL bank cleared');
    game.jackpotLit = true;
    showBanner(game, 'JACKPOT LIT — SHOOT THE RAMP');
    return true;
  }
  return false;
}

export function resetDropTargets(table) {
  table.dropTargets.forEach((t) => { t.down = false; });
}

export function collectRamp(game, table) {
  if (game.jackpotLit) {
    game.jackpotLit = false;
    award(game, SCORE.jackpot, 'RAMP JACKPOT');
    showBanner(game, game.multiball ? 'JACKPOT!' : 'JACKPOT — MULTIBALL!', 2.8);
    resetDropTargets(table);
    return 'jackpot';
  }
  award(game, SCORE.ramp, 'Wire ramp');
  return 'ramp';
}

export function finishGame(game) {
  game.phase = 'gameOver';
  if (game.score > game.highScore) {
    game.highScore = game.score;
    localStorage.setItem('neon-reef-high', String(game.highScore));
  }
}
