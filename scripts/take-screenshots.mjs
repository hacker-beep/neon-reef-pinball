// Take Neon Reef Pinball's screenshots with headless Chromium (Playwright), one per
// staged scene in shots.json, and smoke-test real gameplay: launch a ball, flip both
// flippers, and confirm the ball stays in play with no page errors.
// Usage: node scripts/take-screenshots.mjs
import { chromium } from '/home/hatch/workspace/makefun/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));

const server = spawn(process.execPath, ['serve.ts', '--port', '8093'], { cwd: root, stdio: 'pipe' });
await new Promise((resolve) => setTimeout(resolve, 1200));

const browser = await chromium.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-proxy-server'],
});
const page = await browser.newPage({ viewport: { width: 1152, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

for (const shot of shots) {
  await page.goto(`http://localhost:8093/${shot.query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 20000 });
  await page.waitForTimeout(200);
  const path = join(root, 'screenshots', shot.name);
  await page.screenshot({ path, type: 'jpeg', quality: 84 });
  const size = statSync(path).size;
  console.log(`${shot.name}: ${size} bytes${size > 262144 ? '  OVER 256 KiB!' : ''}`);
}

// Gameplay smoke test: a full-power launch MUST orbit over the arch into the top
// lanes and score, and the ball must survive at least 3 seconds with flipper assists
// (flip whichever side the ball is falling toward). Any of those failing is a hard
// failure — a pinball table whose plunge dies in the lane is not shippable.
await page.goto('http://localhost:8093/', { waitUntil: 'load' });
await page.keyboard.press('Enter');
await page.waitForTimeout(300);
const launchAt = Date.now();
await page.evaluate(() => window.__neonReef.launchBall(1.0));
let minY = Infinity;
let maxScore = 0;
let firstDrainMs = null;
const events = new Set();
let state = null;
for (let i = 0; i < 60; i++) {
  await page.waitForTimeout(100);
  state = await page.evaluate(() => {
    const g = window.__neonReef.game;
    return {
      phase: g.phase,
      score: g.score,
      ballNumber: g.ballNumber,
      balls: g.balls.map((b) => ({
        x: Math.round(b.x), y: Math.round(b.y), vy: Math.round(b.vy), state: b.state,
      })),
      lastEvent: g.lastEvent,
    };
  });
  for (const b of state.balls) if (b.state === 'play') minY = Math.min(minY, b.y);
  maxScore = Math.max(maxScore, state.score);
  if (state.lastEvent) events.add(state.lastEvent);
  const drained = state.ballNumber > 1 || state.phase === 'gameOver'
    || state.balls.some((b) => b.state === 'plunger');
  if (drained && firstDrainMs === null) firstDrainMs = Date.now() - launchAt;
  // Flipper assist: flip the side the lowest falling ball is heading for.
  const falling = state.balls
    .filter((b) => b.state === 'play' && b.vy > 0 && b.y > 600)
    .sort((a, b) => b.y - a.y)[0];
  if (falling) {
    const key = falling.x < 250 ? 'KeyZ' : 'Slash';
    await page.keyboard.down(key);
    await page.waitForTimeout(90);
    await page.keyboard.up(key);
  }
}
console.log('smoke test:', JSON.stringify({ ...state, minY, maxScore, firstDrainMs, events: [...events] }));
const failures = [];
if (minY > 220) failures.push(`full plunge never reached the top lanes (minY=${minY}, want <=220)`);
if (maxScore <= 0) failures.push('score stayed 0 after a full-power launch');
if (firstDrainMs !== null && firstDrainMs < 3000) {
  failures.push(`ball drained after only ${firstDrainMs}ms (want >=3000ms of play)`);
}
if (failures.length) {
  console.error(`SMOKE TEST FAILED:\n${failures.join('\n')}`);
  errors.push(...failures);
}
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors');

await browser.close();
server.kill();
if (errors.length) process.exitCode = 1;
