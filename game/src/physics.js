// Circle-vs-capsule collision for the ball against walls, posts, bumpers and flippers.
// A flipper is a rotating capsule: the contact point inherits the flipper's surface velocity,
// which is what throws the ball up the table when you flip through it.

export function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return { x: x1 + dx * t, y: y1 + dy * t, t };
}

// Push the ball out of a capsule and reflect its velocity. `surfaceVx/Vy` is the velocity of
// the capsule surface at the contact (non-zero only for flippers). Returns the impact speed
// along the normal, or 0 when there was no contact.
export function collideCapsule(ball, x1, y1, x2, y2, capsuleRadius, restitution, surfaceVx = 0, surfaceVy = 0) {
  const near = closestPointOnSegment(ball.x, ball.y, x1, y1, x2, y2);
  let nx = ball.x - near.x;
  let ny = ball.y - near.y;
  const dist = Math.hypot(nx, ny);
  const minDist = ball.r + capsuleRadius;
  if (dist >= minDist) return 0;
  if (dist < 0.0001) { nx = 0; ny = -1; } else { nx /= dist; ny /= dist; }
  ball.x = near.x + nx * minDist;
  ball.y = near.y + ny * minDist;
  const relVx = ball.vx - surfaceVx;
  const relVy = ball.vy - surfaceVy;
  const vn = relVx * nx + relVy * ny;
  if (vn < 0) {
    const tx = -ny;
    const ty = nx;
    const vt = relVx * tx + relVy * ty;
    const friction = 0.985;
    ball.vx = surfaceVx + tx * vt * friction - nx * vn * restitution;
    ball.vy = surfaceVy + ty * vt * friction - ny * vn * restitution;
    return -vn;
  }
  // Resting contact: still carry the ball with a moving surface (a rising flipper lifts it).
  if (surfaceVx !== 0 || surfaceVy !== 0) {
    ball.vx += surfaceVx * 0.35;
    ball.vy += surfaceVy * 0.35;
  }
  return 0.001;
}

export function collideCircle(ball, cx, cy, cr, restitution, kick = 0) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const dist = Math.hypot(nx, ny);
  const minDist = ball.r + cr;
  if (dist >= minDist) return 0;
  if (dist < 0.0001) { nx = 0; ny = -1; } else { nx /= dist; ny /= dist; }
  ball.x = cx + nx * minDist;
  ball.y = cy + ny * minDist;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
  }
  if (kick > 0) {
    ball.vx += nx * kick;
    ball.vy += ny * kick;
  }
  return Math.max(0.001, -vn);
}

// One flipper's pose for this instant. Angle eases toward its target at a fixed angular
// speed; `omega` is the signed angular velocity the physics step should use.
export function makeFlipper(def) {
  return {
    ...def,
    angle: def.restAngle,
    omega: 0,
    pressed: false,
    tipX: def.pivotX + Math.cos(def.restAngle) * def.length,
    tipY: def.pivotY + Math.sin(def.restAngle) * def.length,
  };
}

const FLIP_SPEED_UP = 26; // radians per second going up: a snap, not a lift
const FLIP_SPEED_DOWN = 13;

export function stepFlipper(flipper, dt) {
  const target = flipper.pressed ? flipper.upAngle : flipper.restAngle;
  const speed = flipper.pressed ? FLIP_SPEED_UP : FLIP_SPEED_DOWN;
  const delta = target - flipper.angle;
  const maxStep = speed * dt;
  const step = Math.max(-maxStep, Math.min(maxStep, delta));
  flipper.angle += step;
  flipper.omega = dt > 0 ? step / dt : 0;
  flipper.tipX = flipper.pivotX + Math.cos(flipper.angle) * flipper.length;
  flipper.tipY = flipper.pivotY + Math.sin(flipper.angle) * flipper.length;
}

export function collideFlipper(ball, flipper) {
  const near = closestPointOnSegment(ball.x, ball.y, flipper.pivotX, flipper.pivotY, flipper.tipX, flipper.tipY);
  const rx = near.x - flipper.pivotX;
  const ry = near.y - flipper.pivotY;
  // Surface velocity of a rotating body: omega cross r.
  const surfaceVx = -flipper.omega * ry;
  const surfaceVy = flipper.omega * rx;
  return collideCapsule(ball, flipper.pivotX, flipper.pivotY, flipper.tipX, flipper.tipY, 9, 0.32, surfaceVx, surfaceVy);
}
