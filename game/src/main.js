// Neon Reef Pinball — main loop: fixed-step physics, ball lifecycle, scoring events,
// and deterministic staged states for screenshots (?shot=cover|action|mode|title).

import { RULES, SCORE, TABLE } from './config.js';
import { buildTable, DRAIN_Y, FLIPPERS, PLUNGER } from './table-layout.js';
import { collideCapsule, collideCircle, collideFlipper, makeFlipper, stepFlipper } from './physics.js';
import { award, collectRamp, createGame, finishGame, hitDropTarget, lightLane, resetDropTargets, showBanner } from './rules.js';
import { drawTable, rampPosition } from './render-table.js';
import { drawHud, drawOverlay } from './render-hud.js';
import { sfx, unlockAudio } from './audio.js';
import { createInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const table = buildTable();
const flippers = FLIPPERS.map(makeFlipper);
let game = createGame();
let nudgeCooldownUntil = 0;
let plungerCharging = false;

function makeBall(x, y, vx = 0, vy = 0, state = 'play') {
  return { x, y, vx, vy, r: TABLE.ballRadius, state, rampDistance: 0, trail: [], laneCooldown: 0, spinnerCooldown: 0 };
}

function serveBall() {
  game.balls = [makeBall(PLUNGER.x, PLUNGER.restY, 0, 0, 'plunger')];
  game.ballSaveUntil = 0;
  game.lastEvent = `Ball ${game.ballNumber} — hold SPACE, release to launch`;
}

function startGame() {
  const high = game.highScore;
  game = createGame();
  game.highScore = high;
  game.phase = 'playing';
  table.lanes.forEach((l) => { l.lit = false; });
  resetDropTargets(table);
  serveBall();
  statusEl.textContent = 'Neon Reef Pinball started. Ball 1 ready to launch.';
}

function burst(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 220;
    game.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
      r: 2 + Math.random() * 3, color, life: 0.55, maxLife: 0.55,
    });
  }
}

function launchBall(power) {
  const ball = game.balls.find((b) => b.state === 'plunger');
  if (!ball) return;
  ball.state = 'play';
  // A soft plunge drops into the REEF lanes for the skill shot; a full plunge orbits.
  // Full power: vy -1700 against gravity 1500 climbs ~960 units from y=730, well over
  // the top arch; ~55% power peaks near the REEF lane sensors for the skill shot.
  ball.vy = -(1050 + power * 650);
  ball.vx = 0;
  game.ballSaveUntil = game.time + RULES.ballSaveSeconds;
  sfx.launch();
  game.lastEvent = power < 0.65 ? 'Soft plunge — skill shot live' : 'Launched!';
}

const input = createInput(canvas, {
  onAnyGesture: unlockAudio,
  onFlipper(side, pressed) {
    const flipper = flippers.find((f) => f.side === side);
    if (flipper) flipper.pressed = pressed && !game.tilted;
    if (pressed && game.phase === 'playing') sfx.flipper();
  },
  onPlungerStart() {
    if (game.phase === 'title' || game.phase === 'gameOver') { startGame(); return; }
    plungerCharging = true;
  },
  onPlungerRelease(power) {
    plungerCharging = false;
    if (game.phase === 'playing') launchBall(Math.max(0.12, power));
  },
  onTap() {
    if (game.phase === 'title' || game.phase === 'gameOver') startGame();
  },
  onNudge(direction) {
    if (game.phase !== 'playing' || game.time < nudgeCooldownUntil) return;
    nudgeCooldownUntil = game.time + RULES.nudgeCooldownSeconds;
    for (const ball of game.balls) {
      if (ball.state === 'play') ball.vx += direction * 190;
    }
    game.tiltWarnings += 1;
    if (game.tiltWarnings >= RULES.tiltWarningsBeforeTilt) {
      game.tilted = true;
      flippers.forEach((f) => { f.pressed = false; });
      showBanner(game, 'TILT!', 2.6);
      game.lastEvent = 'Tilted — flippers dead for this ball';
    } else {
      showBanner(game, 'TILT WARNING', 1.1);
    }
    sfx.tiltWarning();
  },
  onPause() {
    if (game.phase === 'playing') game.phase = 'paused';
    else if (game.phase === 'paused') game.phase = 'playing';
  },
  onRestart() {
    startGame();
  },
});

function onBumperHit(bumper, ball) {
  bumper.flash = 1;
  award(game, SCORE.bumper, `${bumper.name} bumper`);
  burst(ball.x, ball.y, bumper.hue, 10);
  sfx.bumper();
}

function stepBall(ball, dt) {
  if (ball.state === 'plunger') return;

  if (ball.state === 'ramp') {
    ball.rampDistance += dt * 620;
    const pos = rampPosition(table, ball.rampDistance);
    ball.x = pos.x;
    ball.y = pos.y;
    if (ball.rampDistance >= pos.total) {
      ball.state = 'play';
      ball.vx = -40;
      ball.vy = 260;
      game.lastEvent = 'Ramp return — right inlane';
    }
    return;
  }

  ball.vy += TABLE.gravity * dt;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > TABLE.maxBallSpeed) {
    ball.vx *= TABLE.maxBallSpeed / speed;
    ball.vy *= TABLE.maxBallSpeed / speed;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.laneCooldown = Math.max(0, ball.laneCooldown - dt);
  ball.spinnerCooldown = Math.max(0, ball.spinnerCooldown - dt);

  // Walls and guides.
  for (const s of table.segments) {
    const impact = collideCapsule(ball, s.x1, s.y1, s.x2, s.y2, 4.5, s.restitution);
    if (impact > 0) {
      if (s.kind === 'slingshot' && impact > 60) {
        // Slingshots kick the ball away from their face, toward the opposite flipper.
        const dir = s.x1 < 250 ? 1 : -1;
        ball.vx += dir * 330;
        ball.vy += 240;
        s.flash = 1;
        award(game, SCORE.slingshot, 'Slingshot');
        sfx.slingshot();
      } else if (impact > 420) {
        s.flash = Math.max(s.flash, 0.5);
      }
    }
  }
  for (const post of table.posts) collideCircle(ball, post.x, post.y, post.r, 0.55);

  for (const bumper of table.bumpers) {
    if (collideCircle(ball, bumper.x, bumper.y, bumper.r, 0.55, 430) > 0) onBumperHit(bumper, ball);
  }

  for (const standup of table.standups) {
    if (collideCircle(ball, standup.x, standup.y, standup.r, 0.6, 260) > 0 && standup.flash <= 0) {
      standup.flash = 1;
      award(game, SCORE.standupTarget, `${standup.label} target`);
      burst(ball.x, ball.y, '#19f0c8', 12);
      sfx.target();
    }
  }

  for (const target of table.dropTargets) {
    if (target.down) continue;
    const impact = collideCapsule(ball, target.x, target.y - target.halfHeight, target.x, target.y + target.halfHeight, 7, 0.45);
    if (impact > 40) {
      target.flash = 1;
      const bankCleared = hitDropTarget(game, table, target);
      burst(target.x - 14, target.y, '#ff5d7e', 16);
      if (bankCleared) sfx.dropBank(); else sfx.target();
    }
  }

  // Rollover lanes: passing through the sensor lights the letter.
  if (ball.laneCooldown <= 0) {
    for (const lane of table.lanes) {
      if (Math.hypot(ball.x - lane.x, ball.y - lane.y) < lane.r) {
        lane.flash = 1;
        ball.laneCooldown = 0.8;
        const wasFirstTouch = game.ballSaveUntil > game.time && game.score < SCORE.skillShot;
        lightLane(game, table, lane);
        if (wasFirstTouch && ball.vy > 0) award(game, SCORE.skillShot, 'Skill shot');
        sfx.lane();
        break;
      }
    }
  }

  // Spinner: each pass through the left orbit gate spins it and ticks points.
  const spinner = table.spinner;
  if (ball.spinnerCooldown <= 0 && Math.abs(ball.x - spinner.x) < 24 && Math.abs(ball.y - spinner.y) < 16) {
    spinner.spin += Math.min(28, Math.abs(ball.vy) * 0.03 + 8);
    spinner.flash = 1;
    ball.spinnerCooldown = 0.5;
    award(game, SCORE.spinnerTick, 'Spinner');
    sfx.spinner();
  }

  // Ramp mouth: only a ball travelling up through the funnel is captured.
  if (ball.vy < -240 && Math.abs(ball.x - 205) < 24 && ball.y > 452 && ball.y < 512) {
    ball.state = 'ramp';
    ball.rampDistance = 0;
    const result = collectRamp(game, table);
    burst(205, 470, game.jackpotLit ? '#ffc53d' : '#ff3df2', 22);
    if (result === 'jackpot') {
      sfx.jackpot();
      if (!game.multiball) {
        game.multiball = true;
        const extra = makeBall(PLUNGER.x, PLUNGER.restY, 0, 0, 'plunger');
        game.balls.push(extra);
        setTimeout(() => { if (extra.state === 'plunger') { extra.state = 'play'; extra.vy = -1620; } }, 650);
      }
    } else {
      sfx.ramp();
    }
  }

  for (const flipper of flippers) collideFlipper(ball, flipper);
}

function onDrain(ball) {
  game.balls = game.balls.filter((b) => b !== ball);
  if (game.balls.length > 0) {
    if (game.balls.length === 1) game.multiball = false;
    game.lastEvent = 'One ball drained — keep going';
    sfx.drain();
    return;
  }
  game.multiball = false;
  if (!game.tilted && game.time < game.ballSaveUntil) {
    award(game, SCORE.ballSaveBonus, 'Ball saved');
    showBanner(game, 'BALL SAVED');
    sfx.ballSave();
    serveBall();
    game.ballSaveUntil = game.time + 6;
    return;
  }
  sfx.drain();
  game.tilted = false;
  game.tiltWarnings = 0;
  if (game.ballNumber >= RULES.ballsPerGame) {
    finishGame(game);
    sfx.gameOver();
    statusEl.textContent = `Game over. Final score ${game.score.toLocaleString('en-US')}.`;
  } else {
    game.ballNumber += 1;
    showBanner(game, `BALL ${game.ballNumber}`, 1.6);
    serveBall();
  }
}

function stepGame(dt) {
  game.time += dt;
  input.update(dt);
  for (const flipper of flippers) {
    if (game.tilted) flipper.pressed = false;
    stepFlipper(flipper, dt);
  }

  const substeps = Math.max(1, Math.round(dt * TABLE.substepHz));
  const subDt = dt / substeps;
  for (let i = 0; i < substeps; i++) {
    for (const ball of [...game.balls]) {
      stepBall(ball, subDt);
      if (ball.state === 'play' && ball.y > DRAIN_Y) onDrain(ball);
    }
  }

  for (const ball of game.balls) {
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 9) ball.trail.shift();
  }
  game.particles = game.particles.filter((p) => {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    return p.life > 0;
  });
  const decay = (obj) => { obj.flash = Math.max(0, obj.flash - dt * 2.6); };
  table.segments.forEach(decay);
  table.bumpers.forEach(decay);
  table.lanes.forEach(decay);
  table.dropTargets.forEach(decay);
  table.standups.forEach(decay);
  decay(table.spinner);
  table.spinner.angle += table.spinner.spin * dt;
  table.spinner.spin *= Math.pow(0.25, dt);
  if (table.spinner.spin > 2 && Math.random() < dt * 14) {
    award(game, SCORE.spinnerTick, 'Spinner');
  }
}

// ---- View layout: table + fixed-width HUD as one centred group. ----
function computeView() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * devicePixelRatio);
  canvas.height = Math.round(h * devicePixelRatio);
  // Below ~760px the HUD would squeeze the table, so it hides and the table centres.
  const showHud = w >= 760;
  const hudW = showHud ? 308 : 0;
  const gap = showHud ? 18 : 0;
  const tableScale = Math.min((w - hudW - gap - 32) / TABLE.width, (h - 16) / TABLE.height);
  const tableW = TABLE.width * tableScale;
  const tableH = TABLE.height * tableScale;
  const groupW = tableW + gap + hudW;
  const tableX = Math.max(8, (w - groupW) / 2);
  return {
    scale: tableScale,
    tableX,
    tableY: (h - tableH) / 2,
    tableW,
    tableH,
    showHud,
    hudX: tableX + tableW + gap,
    // HUD content is 716px tall; centre it, never clip the status line at 800px.
    hudY: Math.max(12, (h - 716) / 2),
    hudW,
  };
}

let view = computeView();
window.addEventListener('resize', () => { view = computeView(); });

function draw() {
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  const grad = ctx.createRadialGradient(
    window.innerWidth * 0.38, window.innerHeight * 0.42, 60,
    window.innerWidth * 0.5, window.innerHeight * 0.5, window.innerWidth * 0.75);
  grad.addColorStop(0, '#0a3d63');
  grad.addColorStop(0.55, '#052742');
  grad.addColorStop(1, '#02121f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  ctx.save();
  ctx.translate(view.tableX, view.tableY);
  ctx.scale(view.scale, view.scale);
  drawTable(ctx, game, table, flippers, plungerCharging ? input.state.plungerPower : 0);
  ctx.restore();
  if (view.showHud) drawHud(ctx, game, table, view);
  drawOverlay(ctx, game, view);
}

// ---- Deterministic staged states for screenshots: real renders of the real game. ----
function stageShot(name) {
  startGame();
  game.time = 42;
  if (name === 'title') {
    game.phase = 'title';
    game.score = 0;
    game.balls = [makeBall(PLUNGER.x, PLUNGER.restY, 0, 0, 'plunger')];
    return;
  }
  game.ballNumber = 2;
  game.multiplier = 3;
  game.score = 1284500;
  game.highScore = 2410750;
  table.lanes[0].lit = true;
  table.lanes[1].lit = true;
  table.lanes[3].lit = true;
  table.dropTargets[0].down = true;
  table.dropTargets[1].down = true;
  game.ballSaveUntil = game.time + 9;
  game.lastEvent = 'Pearl Pop bumper +3,000';

  if (name === 'cover') {
    game.jackpotLit = true;
    game.multiplier = 5;
    game.score = 2847500;
    game.highScore = 3910750;
    table.lanes.forEach((l) => { l.lit = true; });
    table.dropTargets.forEach((t) => { t.down = true; });
    game.balls = [makeBall(252, 468, 260, 380)];
    game.balls[0].trail = [
      { x: 196, y: 386 }, { x: 208, y: 404 }, { x: 220, y: 422 },
      { x: 232, y: 438 }, { x: 242, y: 453 },
    ];
    table.bumpers.forEach((b, i) => { b.flash = 0.55 - i * 0.12; });
    table.standups[0].flash = 0.6;
    burst(250, 300, '#2ee6ff', 22);
    burst(148, 322, '#ff5d7e', 16);
    burst(352, 322, '#ffc53d', 16);
    showBanner(game, 'JACKPOT LIT!', 2.0);
    game.lastEvent = 'CORAL bank cleared — ramp jackpot lit';
  } else if (name === 'action') {
    game.multiball = true;
    game.score = 1962750;
    game.balls = [makeBall(150, 520, 320, -260), makeBall(356, 612, -280, 180)];
    flippers[0].pressed = true;
    table.bumpers[2].flash = 0.45;
    table.standups[0].flash = 0.5;
    burst(356, 612, '#ffc53d', 16);
    showBanner(game, 'MULTIBALL!', 2.0);
    game.lastEvent = 'CORAL bank cleared +75,000';
  } else if (name === 'mode') {
    game.jackpotLit = false;
    game.score = 1541250;
    const ball = makeBall(0, 0, 0, 0, 'ramp');
    ball.rampDistance = 330;
    const pos = rampPosition(table, ball.rampDistance);
    ball.x = pos.x;
    ball.y = pos.y;
    game.balls = [ball];
    burst(205, 470, '#ffc53d', 24);
    showBanner(game, 'JACKPOT — MULTIBALL!', 2.0);
    game.lastEvent = 'RAMP JACKPOT +450,000';
  }
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(shot);

let lastTimestamp = performance.now();
let framesRendered = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (game.phase === 'playing' && !shot) stepGame(dt);
  else {
    game.time += dt;
    for (const flipper of flippers) stepFlipper(flipper, dt);
    game.particles = game.particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return p.life > 0;
    });
  }
  draw();
  framesRendered += 1;
  if (shot && framesRendered >= 4) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for headless verification (not used by the game itself).
window.__neonReef = {
  get game() { return game; },
  startGame,
  launchBall,
  setFlipper(side, pressed) {
    const flipper = flippers.find((f) => f.side === side);
    if (flipper) flipper.pressed = pressed;
  },
};
