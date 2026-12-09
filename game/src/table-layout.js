// The physical table: wall segments, bumpers, lanes, targets and the wire-ramp path.
// Coordinates are table units (see config.js). Segments are one-sided-agnostic capsules;
// `kind` tells the rules engine what a hit means, `restitution` how lively the bounce is.

function seg(x1, y1, x2, y2, kind = 'wall', restitution = 0.42) {
  return { x1, y1, x2, y2, kind, restitution, flash: 0 };
}

function arc(points, kind = 'wall', restitution = 0.42) {
  const out = [];
  for (let i = 0; i + 1 < points.length; i++) {
    out.push(seg(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], kind, restitution));
  }
  return out;
}

export function buildTable() {
  const segments = [
    // Outer cabinet: left wall, the great top arch the plunger shot travels, right wall.
    seg(18, 200, 18, 655),
    ...arc([[18, 200], [26, 118], [72, 58], [150, 30], [250, 20], [352, 28], [432, 58], [474, 116], [486, 196]]),
    seg(486, 196, 486, 786),
    // Plunger lane divider. Its top ends at y=252 so a launched ball can cross into play,
    // while a ball in play can only re-enter the lane over the one-way gate at the top.
    // Lane is 450..486 (36 wide) with the ball centred at 468: 18 units to each wall,
    // clear of the 15.5-unit capsule contact distance, so the launch never scrapes.
    seg(450, 252, 450, 744),
    seg(450, 744, 486, 744), // plunger floor the ball rests on
    // Lower-left: outlane wall curving to the drain, outlane divider, inlane guide to the flipper.
    ...arc([[18, 655], [24, 712], [46, 758], [84, 792]]),
    seg(78, 598, 78, 692),
    seg(78, 700, 156, 746, 'guide', 0.25),
    // Lower-right mirror (the plunger divider is the outer wall on this side).
    ...arc([[450, 655], [446, 712], [428, 758], [396, 792]]),
    seg(422, 598, 422, 692),
    seg(422, 700, 344, 746, 'guide', 0.25),
    // Rollover lane dividers spelling R-E-E-F across the top.
    seg(140, 84, 140, 162, 'laneDivider', 0.35),
    seg(240, 84, 240, 162, 'laneDivider', 0.35),
    seg(340, 84, 340, 162, 'laneDivider', 0.35),
    // Left orbit guide: forms the spinner lane against the left wall.
    ...arc([[92, 238], [88, 320], [88, 430], [96, 512]]),
    // Ramp mouth funnel, centre table: two posts the ball shoots between, going up.
    seg(176, 548, 190, 468, 'rampPost', 0.3),
    seg(234, 548, 220, 468, 'rampPost', 0.3),
    // Slingshots: lively triangles above each flipper.
    seg(104, 612, 104, 686, 'slingSide', 0.5),
    seg(104, 612, 174, 686, 'slingshot', 0.9),
    seg(104, 686, 174, 686, 'slingSide', 0.5),
    seg(396, 612, 396, 686, 'slingSide', 0.5),
    seg(396, 612, 326, 686, 'slingshot', 0.9),
    seg(396, 686, 326, 686, 'slingSide', 0.5),
  ];

  const bumpers = [
    { x: 148, y: 322, r: 33, name: 'Coral Pop', hue: '#ff5d7e', flash: 0 },
    { x: 250, y: 266, r: 35, name: 'Pearl Pop', hue: '#2ee6ff', flash: 0 },
    { x: 352, y: 322, r: 33, name: 'Anemone Pop', hue: '#ffc53d', flash: 0 },
  ];

  // Rollover sensors: crossing one lights its letter of REEF.
  const lanes = [90, 190, 290, 390].map((x, i) => ({ x, y: 128, r: 26, letter: 'REEF'[i], lit: false, flash: 0 }));

  // Drop-target bank on the right wall: knock all three down to light the ramp jackpot.
  const dropTargets = [398, 452, 506].map((y, i) => ({
    x: 440, y, halfHeight: 19, down: false, flash: 0, label: ['C', 'O', 'R'][i],
  }));

  // Standup targets on the left orbit guide: quick points and multiplier pressure.
  const standups = [
    { x: 100, y: 468, r: 15, flash: 0, label: 'KELP' },
    { x: 104, y: 540, r: 15, flash: 0, label: 'TIDE' },
  ];

  const spinner = { x: 53, y: 318, angle: 0, spin: 0, flash: 0 };

  // Wire ramp: enters at the centre mouth, climbs over the bumpers, and returns the ball
  // down the right side into the right inlane. The ball is carried along this path.
  const rampPath = [
    [205, 492], [205, 428], [222, 362], [268, 308], [330, 272], [392, 258],
    [428, 292], [436, 356], [436, 452], [434, 548], [430, 628], [424, 676],
  ];

  const posts = [
    { x: 140, y: 168, r: 7 }, { x: 240, y: 168, r: 7 }, { x: 340, y: 168, r: 7 },
    { x: 78, y: 592, r: 7 }, { x: 422, y: 592, r: 7 },
    { x: 450, y: 246, r: 7 },
  ];

  return { segments, bumpers, lanes, dropTargets, standups, spinner, rampPath, posts };
}

export const FLIPPERS = [
  { side: 'left', pivotX: 170, pivotY: 750, length: 72, restAngle: 0.56, upAngle: -0.62 },
  { side: 'right', pivotX: 330, pivotY: 750, length: 72, restAngle: Math.PI - 0.56, upAngle: Math.PI + 0.62 },
];

export const PLUNGER = { x: 468, restY: 730, laneTopY: 120 };
export const DRAIN_Y = 806;
