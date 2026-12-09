// The side panel: score, ball, multiplier, REEF progress, missions and controls.
// Drawn in window space beside the table so the playfield itself stays uncluttered.

import { PALETTE, RULES } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(13, 62, 94, 0.96)');
  grad.addColorStop(1, 'rgba(5, 30, 50, 0.96)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(46, 230, 255, 0.65)';
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 13);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 61, 242, 0.28)';
  ctx.stroke();
}

export function drawHud(ctx, game, table, view) {
  const x = view.hudX;
  const w = view.hudW;
  let y = view.hudY;

  // Backglass marquee: a bulb-lit sign over the title, like the real machine's head.
  panel(ctx, x, y, w, 86);
  const chase = Math.floor(game.time * 6) % 2;
  for (let i = 0; i < 14; i++) {
    const bx = x + 14 + i * ((w - 28) / 13);
    for (const by of [y + 9, y + 77]) {
      ctx.beginPath();
      ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
      const lit = (i + (by > y + 40 ? 1 : 0)) % 2 === chase;
      ctx.fillStyle = lit ? PALETTE.amber : 'rgba(255, 197, 61, 0.30)';
      if (lit) { ctx.shadowColor = PALETTE.amber; ctx.shadowBlur = 10; }
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 14;
  ctx.fillText('NEON REEF', x + w / 2, y + 42);
  ctx.shadowBlur = 0;
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.magenta;
  ctx.shadowColor = PALETTE.magenta;
  ctx.shadowBlur = 10;
  ctx.fillText('P I N B A L L', x + w / 2, y + 68);
  ctx.shadowBlur = 0;
  ctx.textAlign = 'left';
  y += 98;

  panel(ctx, x, y, w, 118);
  ctx.fillStyle = 'rgba(190, 240, 255, 0.8)';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText('SCORE', x + 18, y + 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 12;
  ctx.fillText(game.score.toLocaleString('en-US'), x + 16, y + 74);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(190, 240, 255, 0.85)';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`HIGH ${Math.max(game.highScore, game.score).toLocaleString('en-US')}`, x + 18, y + 100);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`${game.multiplier}x`, x + w - 18, y + 40);
  ctx.fillStyle = 'rgba(190, 240, 255, 0.85)';
  ctx.font = '800 15px system-ui, sans-serif';
  const ballLabel = game.multiball ? 'MULTIBALL' : `BALL ${Math.min(game.ballNumber, RULES.ballsPerGame)} / ${RULES.ballsPerGame}`;
  ctx.fillText(ballLabel, x + w - 18, y + 100);
  ctx.textAlign = 'left';
  y += 134;

  // REEF letter progress.
  panel(ctx, x, y, w, 84);
  ctx.fillStyle = 'rgba(190, 240, 255, 0.8)';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('TOP LANES — SPELL REEF FOR MULTIPLIER', x + 18, y + 24);
  table.lanes.forEach((lane, i) => {
    const cx = x + 44 + i * ((w - 88) / 3);
    const cy = y + 54;
    ctx.beginPath();
    ctx.arc(cx, cy, 21, 0, Math.PI * 2);
    ctx.fillStyle = lane.lit ? PALETTE.amber : 'rgba(16, 64, 92, 0.95)';
    if (lane.lit) { ctx.shadowColor = PALETTE.amber; ctx.shadowBlur = 16; }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = lane.lit ? '#ffffff' : 'rgba(120, 210, 235, 0.6)';
    ctx.stroke();
    ctx.fillStyle = lane.lit ? '#062033' : 'rgba(210, 245, 255, 0.9)';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lane.letter, cx, cy + 8);
    ctx.textAlign = 'left';
  });
  y += 100;

  // Missions, with live completion state.
  panel(ctx, x, y, w, 196);
  ctx.fillStyle = 'rgba(190, 240, 255, 0.8)';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('MISSIONS', x + 18, y + 26);
  const coralDown = table.dropTargets.filter((t) => t.down).length;
  const missions = [
    [`Spell REEF up top`, `multiplier now ${game.multiplier}x`, game.multiplier > 1],
    [`Drop the CORAL bank (${coralDown}/3)`, 'lights the ramp jackpot', game.jackpotLit],
    [game.jackpotLit ? 'SHOOT THE RAMP — JACKPOT!' : 'Shoot the wire ramp', '15,000 · jackpot 150,000 + multiball', game.jackpotLit],
    ['Rip the left spinner', 'orbit shot, 150 a tick', false],
  ];
  missions.forEach(([title, sub, hot], i) => {
    const my = y + 60 + i * 36;
    ctx.fillStyle = hot ? PALETTE.amber : PALETTE.teal;
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(hot ? '◆' : '◇', x + 18, my);
    ctx.fillStyle = hot ? '#ffffff' : 'rgba(230, 250, 255, 0.95)';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(title, x + 44, my);
    ctx.fillStyle = 'rgba(170, 225, 245, 0.75)';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(sub, x + 44, my + 17);
  });
  y += 212;

  panel(ctx, x, y, w, 118);
  ctx.fillStyle = 'rgba(190, 240, 255, 0.8)';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('CONTROLS', x + 18, y + 26);
  ctx.fillStyle = 'rgba(230, 250, 255, 0.95)';
  ctx.font = '700 15px system-ui, sans-serif';
  const lines = [
    'Z / ←  left flipper',
    '/ / →  right flipper',
    'Hold SPACE — release to launch',
    'A/D nudge · P pause · R restart',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 18, y + 52 + i * 21));
  y += 134;

  // Status line: last scoring event, ball-save and tilt state.
  ctx.fillStyle = PALETTE.teal;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(game.lastEvent, x + 2, y + 18);
  const saveLeft = game.ballSaveUntil - game.time;
  if (game.phase === 'playing' && saveLeft > 0 && !game.multiball) {
    ctx.fillStyle = PALETTE.amber;
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(`BALL SAVE ${saveLeft.toFixed(0)}s`, x + 2, y + 44);
  }
  if (game.tiltWarnings > 0 && !game.tilted) {
    ctx.fillStyle = PALETTE.coral;
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(`TILT WARNING ${game.tiltWarnings} / ${RULES.tiltWarningsBeforeTilt}`, x + 170, y + 44);
  }
}

export function drawOverlay(ctx, game, view) {
  if (game.phase === 'playing') return;
  ctx.fillStyle = 'rgba(3, 18, 34, 0.72)';
  ctx.fillRect(view.tableX, view.tableY, view.tableW, view.tableH);
  const cx = view.tableX + view.tableW / 2;
  let y = view.tableY + view.tableH * 0.3;
  ctx.textAlign = 'center';

  // Overlay type scales with the table so text never spills past its frame.
  const unit = view.tableW / 500;
  const maxW = view.tableW * 0.88;
  if (game.phase === 'title') {
    ctx.font = `900 ${Math.round(54 * unit)}px system-ui, sans-serif`;
    ctx.fillStyle = PALETTE.cyan;
    ctx.shadowColor = PALETTE.cyan;
    ctx.shadowBlur = 22;
    ctx.fillText('NEON REEF', cx, y, maxW);
    ctx.fillStyle = PALETTE.magenta;
    ctx.shadowColor = PALETTE.magenta;
    ctx.fillText('PINBALL', cx, y + 58 * unit, maxW);
    ctx.shadowBlur = 0;
    ctx.font = `700 ${Math.max(12, Math.round(17 * unit))}px system-ui, sans-serif`;
    ctx.fillStyle = '#e6faff';
    const lines = [
      'Spell REEF up top for multiplier.',
      'Drop the CORAL bank, then shoot',
      'the wire ramp for jackpot multiball.',
      '',
      'Z / flip · SPACE launch · A/D nudge',
    ];
    lines.forEach((line, i) => ctx.fillText(line, cx, y + (112 + i * 28) * unit, maxW));
    ctx.font = `900 ${Math.round(22 * unit)}px system-ui, sans-serif`;
    ctx.fillStyle = PALETTE.amber;
    if (Math.sin(game.time * 4) > -0.4) ctx.fillText('PRESS ENTER OR TAP TO PLAY', cx, y + (112 + lines.length * 28 + 24) * unit, maxW);
  } else if (game.phase === 'paused') {
    ctx.font = '900 48px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', cx, y + 60);
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillStyle = '#cfeeff';
    ctx.fillText('P to resume · R to restart', cx, y + 104);
  } else if (game.phase === 'gameOver') {
    ctx.font = '900 52px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.coral;
    ctx.shadowColor = PALETTE.coral;
    ctx.shadowBlur = 18;
    ctx.fillText('GAME OVER', cx, y);
    ctx.shadowBlur = 0;
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(game.score.toLocaleString('en-US'), cx, y + 64);
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillStyle = '#cfeeff';
    ctx.fillText(`High score ${game.highScore.toLocaleString('en-US')}`, cx, y + 100);
    ctx.font = '900 23px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.amber;
    if (Math.sin(game.time * 4) > -0.4) ctx.fillText('PRESS ENTER TO PLAY AGAIN', cx, y + 156);
  }
  ctx.textAlign = 'left';
}
