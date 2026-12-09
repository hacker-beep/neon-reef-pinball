// Draws the playfield: reef art, walls, lanes, bumpers, targets, wire ramp, flippers, balls.
// Pure rendering — it reads game state and never changes it (except decaying flash timers
// is left to the main loop).

import { PALETTE, TABLE } from './config.js';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackdrop(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, TABLE.height);
  grad.addColorStop(0, '#0d4d73');
  grad.addColorStop(0.4, '#083a5e');
  grad.addColorStop(0.75, '#062c4c');
  grad.addColorStop(1, '#041f38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);

  // Central lagoon glow so the mid-table never reads as empty dark water.
  const glow = ctx.createRadialGradient(250, 430, 30, 250, 430, 360);
  glow.addColorStop(0, 'rgba(46, 230, 255, 0.20)');
  glow.addColorStop(0.55, 'rgba(25, 240, 200, 0.08)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, TABLE.width, TABLE.height);

  // Caustic light web: deterministic overlapping arcs, like sun through shallow water.
  ctx.save();
  ctx.strokeStyle = 'rgba(150, 235, 255, 0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % 500;
    const y = (i * 211) % 820;
    const r = 26 + (i % 5) * 13;
    ctx.beginPath();
    ctx.arc(x, y, r, (i % 7) * 0.7, (i % 7) * 0.7 + 2.1);
    ctx.stroke();
  }
  ctx.restore();

  // Big reef mural silhouettes mid-table (art only, behind every mechanism).
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#19f0c8';
  for (const [x, y, r] of [[118, 452, 62], [382, 470, 70], [250, 612, 84], [86, 268, 44], [414, 210, 40]]) {
    ctx.beginPath();
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      const rr = r * (k % 2 ? 0.72 : 1);
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // God-rays from the surface.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#bffbff';
  for (let i = 0; i < 5; i++) {
    const x = 40 + i * 105 + Math.sin(game.time * 0.3 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 42, 0);
    ctx.lineTo(x + 96, TABLE.height);
    ctx.lineTo(x + 10, TABLE.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Reef silhouettes along the floor and sides.
  ctx.fillStyle = 'rgba(4, 40, 58, 0.85)';
  const reef = [[0, 820], [0, 700], [36, 742], [58, 688], [86, 752], [120, 820]];
  ctx.beginPath();
  reef.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  [[500, 820], [500, 690], [468, 736], [446, 684], [420, 756], [392, 820]].forEach(([x, y], i) =>
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  ctx.closePath();
  ctx.fill();

  // Coral fans and kelp strokes, deterministic so the table art never flickers.
  const corals = [
    [52, 560, PALETTE.coral], [448, 300, PALETTE.magenta], [66, 210, PALETTE.amber],
    [420, 600, PALETTE.teal], [250, 620, PALETTE.violet], [120, 430, PALETTE.teal],
    [330, 560, PALETTE.coral], [160, 640, PALETTE.magenta], [368, 408, PALETTE.amber],
    [140, 210, PALETTE.teal], [300, 196, PALETTE.coral], [58, 700, PALETTE.violet],
    [442, 700, PALETTE.coral], [250, 716, PALETTE.teal],
  ];
  ctx.lineCap = 'round';
  for (const [x, y, color] of corals) {
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 7;
    for (let branch = -3; branch <= 3; branch++) {
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = branch === 0 ? 6 : 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + branch * 10, y - 30, x + branch * 17, y - 52 + Math.abs(branch) * 5);
      ctx.stroke();
      // Glowing coral tips.
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + branch * 17, y - 52 + Math.abs(branch) * 5, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;

  // Kelp ribbons up both sides + fish silhouettes + starfish: the reef is inhabited.
  ctx.strokeStyle = 'rgba(25, 240, 200, 0.5)';
  ctx.lineWidth = 5;
  for (const x of [34, 466]) {
    for (let s = 0; s < 3; s++) {
      ctx.beginPath();
      ctx.moveTo(x + s * 7 - 7, 760);
      ctx.bezierCurveTo(x - 16, 640, x + 18, 520, x + s * 6 - 6, 400 + s * 60);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(190, 245, 255, 0.30)';
  for (let i = 0; i < 14; i++) {
    const x = 50 + ((i * 149) % 400);
    const y = 190 + ((i * 97) % 480);
    const dir = i % 2 ? 1 : -1;
    ctx.beginPath();
    ctx.ellipse(x, y, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - dir * 12, y);
    ctx.lineTo(x - dir * 21, y - 6);
    ctx.lineTo(x - dir * 21, y + 6);
    ctx.closePath();
    ctx.fill();
  }
  for (const [x, y, color] of [[96, 596, PALETTE.amber], [404, 560, PALETTE.coral], [250, 668, PALETTE.magenta], [150, 380, PALETTE.amber]]) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.75;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      const r = k % 2 ? 6 : 14;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;

  // Rising bubbles.
  ctx.fillStyle = 'rgba(190, 245, 255, 0.35)';
  for (let i = 0; i < 26; i++) {
    const seed = i * 137.5;
    const x = (seed % 470) + 15;
    const y = TABLE.height - ((seed * 3 + game.time * (14 + (i % 5) * 5)) % (TABLE.height + 40));
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // No centre watermark: the ramp crosses mid-table and would clip it.
}

function drawInsert(ctx, x, y, r, lit, color, label) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = lit ? color : 'rgba(10, 50, 74, 0.9)';
  if (lit) { ctx.shadowColor = color; ctx.shadowBlur = 18; }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = lit ? '#ffffff' : 'rgba(120, 210, 235, 0.55)';
  ctx.stroke();
  if (label) {
    ctx.fillStyle = lit ? '#062033' : 'rgba(200, 240, 255, 0.85)';
    ctx.font = `900 ${Math.round(r * 1.05)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 1);
  }
  ctx.restore();
}

function drawWalls(ctx, table) {
  ctx.lineCap = 'round';
  for (const s of table.segments) {
    const hot = s.flash > 0;
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.lineWidth = s.kind === 'slingshot' ? 15 : 12;
    ctx.strokeStyle = hot ? '#ffffff' : s.kind === 'slingshot' ? PALETTE.coral : '#0d4a63';
    ctx.stroke();
    ctx.lineWidth = s.kind === 'slingshot' ? 7 : 5;
    ctx.strokeStyle = hot ? PALETTE.amber : s.kind === 'slingshot' ? '#ffd3dd' : PALETTE.cyan;
    ctx.globalAlpha = s.kind === 'slingshot' ? 1 : 0.75;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const post of table.posts) {
    ctx.beginPath();
    ctx.arc(post.x, post.y, post.r, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.amber;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff3cf';
    ctx.stroke();
  }
  // Slingshot faces get a filled triangle so they read as kickers, not walls.
  for (const flip of [1, -1]) {
    const cx = flip === 1 ? 104 : 396;
    ctx.beginPath();
    ctx.moveTo(cx, 612);
    ctx.lineTo(cx + flip * 70, 686);
    ctx.lineTo(cx, 686);
    ctx.closePath();
    const slingGrad = ctx.createLinearGradient(cx, 612, cx, 686);
    slingGrad.addColorStop(0, 'rgba(255, 93, 126, 0.75)');
    slingGrad.addColorStop(1, 'rgba(184, 31, 69, 0.55)');
    ctx.fillStyle = slingGrad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 227, 234, 0.8)';
    ctx.stroke();
    // Kicker lamp in the middle of each slingshot face.
    ctx.beginPath();
    ctx.arc(cx + flip * 22, 662, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = PALETTE.coral;
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function drawLanes(ctx, table, game) {
  for (const lane of table.lanes) {
    // Lane guide rails.
    ctx.fillStyle = 'rgba(46, 230, 255, 0.12)';
    ctx.fillRect(lane.x - 34, 66, 68, 104);
    drawInsert(ctx, lane.x, lane.y, 21, lane.lit || lane.flash > 0, PALETTE.amber, lane.letter);
  }
  ctx.fillStyle = 'rgba(220, 248, 255, 0.9)';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPELL REEF = MULTIPLIER', 215, 58);
  if (game.multiplier > 1) {
    ctx.fillStyle = PALETTE.amber;
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(`${game.multiplier}x`, 215, 196);
  }
}

function drawBumpers(ctx, table, game) {
  for (const bumper of table.bumpers) {
    const pulse = 1 + Math.sin(game.time * 3 + bumper.x) * 0.02 + bumper.flash * 0.12;
    ctx.save();
    ctx.translate(bumper.x, bumper.y);
    ctx.scale(pulse, pulse);
    // Skirt + lit ring of lamps around the cap, like a real pop bumper.
    ctx.beginPath();
    ctx.arc(0, 4, bumper.r + 10, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 20, 36, 0.8)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, bumper.r + 8, 0, Math.PI * 2);
    ctx.fillStyle = bumper.hue;
    ctx.globalAlpha = 0.35 + bumper.flash * 0.5;
    ctx.fill();
    ctx.globalAlpha = 1;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + game.time * 1.5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (bumper.r + 8), Math.sin(a) * (bumper.r + 8), 3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = bumper.hue;
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.beginPath();
    ctx.arc(0, 0, bumper.r, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(-10, -12, 4, 0, 0, bumper.r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, bumper.hue);
    grad.addColorStop(1, '#123a56');
    ctx.fillStyle = grad;
    ctx.shadowColor = bumper.hue;
    ctx.shadowBlur = bumper.flash > 0 ? 34 : 16;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#eaffff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, bumper.r * 0.46, 0, Math.PI * 2);
    ctx.fillStyle = bumper.flash > 0.55 ? '#ffffff' : 'rgba(6, 32, 51, 0.55)';
    ctx.fill();
    ctx.fillStyle = '#eaffff';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1000', 0, 1);
    ctx.restore();
  }
}

function rampPoint(path, t) {
  const lengths = [];
  let total = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const len = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
    lengths.push(len);
    total += len;
  }
  let want = t * total;
  for (let i = 0; i < lengths.length; i++) {
    if (want <= lengths[i]) {
      const f = lengths[i] === 0 ? 0 : want / lengths[i];
      return {
        x: path[i][0] + (path[i + 1][0] - path[i][0]) * f,
        y: path[i][1] + (path[i + 1][1] - path[i][1]) * f,
        total,
      };
    }
    want -= lengths[i];
  }
  const last = path[path.length - 1];
  return { x: last[0], y: last[1], total };
}

export function rampPosition(table, distance) {
  const { total } = rampPoint(table.rampPath, 0);
  return { ...rampPoint(table.rampPath, Math.min(1, distance / total)), total };
}

function drawRamp(ctx, table, game) {
  const path = table.rampPath;
  // Shadow first so the wire reads as elevated above the playfield.
  for (const [offset, color, width] of [[10, 'rgba(0,0,0,0.35)', 26], [0, 'rgba(20, 90, 120, 0.55)', 24]]) {
    ctx.beginPath();
    path.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y + offset) : ctx.lineTo(x, y + offset)));
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  // Two neon rails with rungs between them.
  for (const side of [-11, 11]) {
    ctx.beginPath();
    path.forEach(([x, y], i) => {
      const next = path[Math.min(i + 1, path.length - 1)];
      const prev = path[Math.max(i - 1, 0)];
      const dx = next[0] - prev[0];
      const dy = next[1] - prev[1];
      const len = Math.hypot(dx, dy) || 1;
      const px = x + (-dy / len) * side;
      const py = y + (dx / len) * side;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.lineWidth = 4;
    ctx.strokeStyle = game.jackpotLit ? PALETTE.amber : PALETTE.magenta;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = game.jackpotLit ? 16 : 8;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.strokeStyle = 'rgba(220, 248, 255, 0.7)';
  ctx.lineWidth = 2.5;
  for (let d = 14; d < 900; d += 34) {
    const p = rampPosition(table, d);
    if (d > p.total) break;
    const q = rampPosition(table, Math.min(p.total, d + 2));
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    ctx.beginPath();
    ctx.moveTo(p.x + (-dy / len) * -11, p.y + (dx / len) * -11);
    ctx.lineTo(p.x + (-dy / len) * 11, p.y + (dx / len) * 11);
    ctx.stroke();
  }
  // Ramp mouth: glowing arch + label so the shot reads from across the table.
  ctx.save();
  ctx.beginPath();
  ctx.arc(205, 500, 30, Math.PI, 0);
  ctx.lineWidth = 7;
  ctx.strokeStyle = game.jackpotLit ? PALETTE.amber : PALETTE.cyan;
  ctx.shadowColor = ctx.strokeStyle;
  ctx.shadowBlur = 14;
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = game.jackpotLit ? PALETTE.amber : '#dff8ff';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.jackpotLit ? 'JACKPOT!' : 'RAMP 15,000', 205, 566);
}

function drawTargets(ctx, table, game) {
  // CORAL drop-target bank on the right wall.
  ctx.fillStyle = 'rgba(220, 248, 255, 0.9)';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(456, 452);
  ctx.rotate(Math.PI / 2);
  ctx.font = '800 10px system-ui, sans-serif';
  ctx.fillText('CORAL BANK', 0, 0);
  ctx.restore();
  for (const target of table.dropTargets) {
    ctx.save();
    ctx.translate(target.x, target.y);
    if (target.down) ctx.globalAlpha = 0.45;
    roundedRect(ctx, -9, -target.halfHeight, 18, target.halfHeight * 2, 5);
    ctx.fillStyle = target.flash > 0 ? '#ffffff' : PALETTE.coral;
    ctx.shadowColor = PALETTE.coral;
    ctx.shadowBlur = target.down ? 0 : 12;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffe3ea';
    ctx.stroke();
    ctx.fillStyle = '#5c0f22';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(target.label, 0, 1);
    ctx.restore();
  }
  for (const standup of table.standups) {
    drawInsert(ctx, standup.x, standup.y, standup.r, standup.flash > 0, PALETTE.teal, '★');
    ctx.fillStyle = 'rgba(220, 248, 255, 0.85)';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(standup.label, standup.x + 4, standup.y + 30);
  }
  // Spinner in the left orbit lane.
  const spinner = table.spinner;
  ctx.save();
  ctx.translate(spinner.x, spinner.y);
  ctx.rotate(spinner.angle);
  ctx.fillStyle = spinner.flash > 0 ? '#ffffff' : PALETTE.amber;
  roundedRect(ctx, -16, -5, 32, 10, 5);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(220, 248, 255, 0.85)';
  ctx.font = '800 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPIN', spinner.x, spinner.y - 26);
  if (game.jackpotLit) {
    drawInsert(ctx, 205, 452, 15, true, PALETTE.amber, 'J');
  }
}

function drawFlippers(ctx, flippers) {
  for (const flipper of flippers) {
    ctx.save();
    ctx.translate(flipper.pivotX, flipper.pivotY);
    ctx.rotate(flipper.angle);
    const grad = ctx.createLinearGradient(0, -14, 0, 14);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, '#ff8fab');
    grad.addColorStop(0.65, PALETTE.coral);
    grad.addColorStop(1, '#b81f45');
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(flipper.length - 8, -7);
    ctx.quadraticCurveTo(flipper.length + 5, 0, flipper.length - 8, 7);
    ctx.lineTo(0, 14);
    ctx.quadraticCurveTo(-14, 0, 0, -14);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.shadowColor = PALETTE.coral;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffe3ea';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.ink;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.amber;
    ctx.fill();
    ctx.restore();
  }
}

function drawPlunger(ctx, game, plungerPower) {
  // Lane label and power meter.
  ctx.save();
  ctx.translate(468, 568);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = 'rgba(220, 248, 255, 0.75)';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LAUNCH', 0, 0);
  ctx.restore();
  const waiting = game.balls.some((b) => b.state === 'plunger');
  if (waiting) {
    const h = 120 * plungerPower;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(460, 612, 16, 120);
    ctx.fillStyle = plungerPower > 0.82 ? PALETTE.coral : PALETTE.amber;
    ctx.fillRect(460, 732 - h, 16, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(460, 612, 16, 120);
  }
  // Plunger rod under the resting ball.
  ctx.fillStyle = '#d9f4ff';
  ctx.fillRect(464, 744, 8, 34);
  ctx.beginPath();
  ctx.arc(468, 786, 11, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.coral;
  ctx.fill();
}

function drawBalls(ctx, game) {
  for (const ball of game.balls) {
    // Motion trail.
    for (let i = 0; i < ball.trail.length; i++) {
      const p = ball.trail[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, ball.r * (0.35 + 0.55 * (i / ball.trail.length)), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(140, 240, 255, ${0.12 + 0.22 * (i / ball.trail.length)})`;
      ctx.fill();
    }
    const grad = ctx.createRadialGradient(ball.x - 4, ball.y - 5, 2, ball.x, ball.y, ball.r + 2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, '#cfe9f5');
    grad.addColorStop(1, '#5d7d94');
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.shadowColor = '#bffbff';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.stroke();
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Lit insert lamps + shot arrows: a real machine is covered in them, and they make
// every shot readable at a glance (orbit, ramp, inlanes, outlanes, drain).
function drawInserts(ctx, game) {
  const chase = Math.floor(game.time * 6) % 3;
  // Orbit lamp trail up the left wall and across the top arch.
  const orbit = [[40, 560], [38, 470], [38, 380], [40, 290], [46, 205], [66, 132],
    [108, 82], [168, 52], [240, 40], [316, 46], [386, 68], [436, 104], [464, 156]];
  for (let i = 0; i < orbit.length; i++) {
    const [x, y] = orbit[i];
    const lit = i % 3 === chase;
    ctx.beginPath();
    ctx.arc(x, y, lit ? 5 : 3.6, 0, Math.PI * 2);
    ctx.fillStyle = lit ? PALETTE.amber : 'rgba(255, 197, 61, 0.35)';
    if (lit) { ctx.shadowColor = PALETTE.amber; ctx.shadowBlur = 12; }
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // Chevron arrows marching into the ramp mouth.
  for (let i = 0; i < 3; i++) {
    const y = 672 - i * 30;
    const lit = game.jackpotLit || i === chase;
    ctx.beginPath();
    ctx.moveTo(182, y);
    ctx.lineTo(205, y - 16);
    ctx.lineTo(228, y);
    ctx.lineTo(228, y + 10);
    ctx.lineTo(205, y - 5);
    ctx.lineTo(182, y + 10);
    ctx.closePath();
    ctx.fillStyle = lit ? (game.jackpotLit ? PALETTE.amber : PALETTE.magenta) : 'rgba(255, 61, 242, 0.30)';
    if (lit) { ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14; }
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // Inlane / outlane inserts + labels, drain warning.
  const lamps = [
    [52, 640, PALETTE.coral, 'OUT'], [396, 640, PALETTE.coral, 'OUT'],
    [92, 718, PALETTE.teal, ''], [408, 718, PALETTE.teal, ''],
  ];
  ctx.font = '900 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const [x, y, color, label] of lamps) {
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 13;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    if (label) {
      ctx.fillStyle = 'rgba(230, 250, 255, 0.95)';
      ctx.fillText(label, x, y - 16);
    }
  }
  ctx.fillStyle = PALETTE.coral;
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.fillText('▼ DRAIN ▼', 250, 802);
  // Multiplier ladder inserts under the bumpers.
  for (let i = 0; i < 5; i++) {
    const lit = game.multiplier > i;
    ctx.beginPath();
    ctx.arc(176 + i * 37, 214, 11, 0, Math.PI * 2);
    ctx.fillStyle = lit ? PALETTE.amber : 'rgba(16, 64, 92, 0.9)';
    if (lit) { ctx.shadowColor = PALETTE.amber; ctx.shadowBlur = 14; }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = lit ? '#ffffff' : 'rgba(120, 210, 235, 0.55)';
    ctx.stroke();
    ctx.fillStyle = lit ? '#062033' : 'rgba(200, 240, 255, 0.85)';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.fillText(`${i + 1}x`, 176 + i * 37, 218);
  }
}

// Apron: the printed cards + art at the foot of a real playfield, between the flippers.
function drawApron(ctx) {
  for (const flip of [1, -1]) {
    const cx = flip === 1 ? 66 : 398;
    ctx.save();
    ctx.translate(cx, 784);
    ctx.rotate(flip * -0.06);
    roundedRect(ctx, -42, -22, 84, 44, 8);
    ctx.fillStyle = 'rgba(6, 34, 54, 0.92)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.cyan;
    ctx.stroke();
    ctx.fillStyle = PALETTE.amber;
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(flip === 1 ? 'NEON REEF' : 'JACKPOT', 0, -4);
    ctx.fillStyle = 'rgba(220, 248, 255, 0.9)';
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.fillText(flip === 1 ? '3 BALLS · 5x MAX' : '150K + MULTIBALL', 0, 11);
    ctx.restore();
  }
}

export function drawTable(ctx, game, table, flippers, plungerPower) {
  drawBackdrop(ctx, game);
  drawInserts(ctx, game);
  drawLanes(ctx, table, game);
  drawRamp(ctx, table, game);
  drawWalls(ctx, table);
  drawTargets(ctx, table, game);
  drawBumpers(ctx, table, game);
  drawApron(ctx);
  drawPlunger(ctx, game, plungerPower);
  drawFlippers(ctx, flippers);
  drawParticles(ctx, game);
  drawBalls(ctx, game);

  // Cabinet frame: chrome rails with a neon pinstripe and corner bolts.
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#0b2f47';
  ctx.strokeRect(7, 7, TABLE.width - 14, TABLE.height - 14);
  ctx.lineWidth = 5;
  const chrome = ctx.createLinearGradient(0, 0, TABLE.width, TABLE.height);
  chrome.addColorStop(0, '#eaffff');
  chrome.addColorStop(0.5, '#5d8aa8');
  chrome.addColorStop(1, '#dff6ff');
  ctx.strokeStyle = chrome;
  ctx.strokeRect(7, 7, TABLE.width - 14, TABLE.height - 14);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = PALETTE.magenta;
  ctx.shadowColor = PALETTE.magenta;
  ctx.shadowBlur = 8;
  ctx.strokeRect(14, 14, TABLE.width - 28, TABLE.height - 28);
  ctx.shadowBlur = 0;
  for (const [x, y] of [[7, 7], [493, 7], [7, 813], [493, 813]]) {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.amber;
    ctx.fill();
  }

  if (game.banner && game.time < game.bannerUntil) {
    ctx.save();
    ctx.translate(250, 392);
    // Pop-in only: clamp hard so a long banner duration can never blow the text up
    // over the whole playfield (staged screenshots once scaled this ~59x).
    const remaining = game.bannerUntil - game.time;
    const scale = Math.min(1.12, 1 + Math.max(0, remaining - 1.9) * 0.6);
    ctx.scale(scale, scale);
    ctx.font = `900 ${game.banner.length > 18 ? 25 : 30}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(4, 24, 46, 0.9)';
    ctx.strokeText(game.banner, 0, 0);
    ctx.fillStyle = PALETTE.amber;
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 18;
    ctx.fillText(game.banner, 0, 0);
    ctx.restore();
  }
}
