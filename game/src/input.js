// Keyboard, mouse and touch input, normalised into table actions.
// Left flipper: Z / Left arrow / left half of the screen. Right flipper: / / Right arrow /
// right half. Plunger: hold and release Space, Down arrow, or press-and-hold the lane.
// Nudge: A/D or a quick swipe. Pause: P. Restart: R. Start: Enter or click.

export function createInput(canvas, handlers) {
  const state = {
    left: false,
    right: false,
    plungerHeld: false,
    plungerPower: 0,
  };

  const leftKeys = new Set(['KeyZ', 'ArrowLeft', 'ShiftLeft']);
  const rightKeys = new Set(['Slash', 'ArrowRight', 'ShiftRight']);
  // Enter only starts the game; it must NOT be a plunger key, or releasing Enter
  // would auto-launch a weak ball the moment the game starts.
  const plungerKeys = new Set(['Space', 'ArrowDown']);

  function setFlipper(side, pressed) {
    if (state[side] === pressed) return;
    state[side] = pressed;
    handlers.onFlipper(side, pressed);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handlers.onAnyGesture();
    if (leftKeys.has(event.code)) { setFlipper('left', true); event.preventDefault(); }
    else if (rightKeys.has(event.code)) { setFlipper('right', true); event.preventDefault(); }
    else if (plungerKeys.has(event.code)) {
      if (!state.plungerHeld) { state.plungerHeld = true; state.plungerPower = 0; handlers.onPlungerStart(); }
      event.preventDefault();
    }
    else if (event.code === 'Enter') handlers.onTap();
    else if (event.code === 'KeyA') handlers.onNudge(-1);
    else if (event.code === 'KeyD') handlers.onNudge(1);
    else if (event.code === 'KeyP' || event.code === 'Escape') handlers.onPause();
    else if (event.code === 'KeyR') handlers.onRestart();
  });

  window.addEventListener('keyup', (event) => {
    if (leftKeys.has(event.code)) setFlipper('left', false);
    else if (rightKeys.has(event.code)) setFlipper('right', false);
    else if (plungerKeys.has(event.code) && state.plungerHeld) {
      state.plungerHeld = false;
      handlers.onPlungerRelease(state.plungerPower);
      state.plungerPower = 0;
    }
  });

  let pointerStart = null;
  canvas.addEventListener('pointerdown', (event) => {
    handlers.onAnyGesture();
    const rect = canvas.getBoundingClientRect();
    const xRatio = (event.clientX - rect.left) / rect.width;
    const yRatio = (event.clientY - rect.top) / rect.height;
    // Press-and-hold the bottom-right corner (the plunger lane side) charges the
    // plunger with mouse/touch; everywhere else a press flips that side.
    const plunger = xRatio > 0.8 && yRatio > 0.62;
    pointerStart = {
      x: event.clientX, y: event.clientY, time: performance.now(),
      side: xRatio < 0.5 ? 'left' : 'right', plunger,
    };
    if (plunger) {
      if (!state.plungerHeld) { state.plungerHeld = true; state.plungerPower = 0; handlers.onPlungerStart(); }
    } else {
      setFlipper(pointerStart.side, true);
    }
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!pointerStart) return;
    const dx = event.clientX - pointerStart.x;
    const quick = performance.now() - pointerStart.time < 260;
    if (pointerStart.plunger) {
      if (state.plungerHeld) {
        state.plungerHeld = false;
        handlers.onPlungerRelease(state.plungerPower);
        state.plungerPower = 0;
      }
    } else {
      setFlipper(pointerStart.side, false);
      if (quick && Math.abs(dx) > 70) handlers.onNudge(dx > 0 ? 1 : -1);
      else if (quick) handlers.onTap();
    }
    pointerStart = null;
  });
  canvas.addEventListener('pointercancel', () => {
    if (pointerStart && !pointerStart.plunger) setFlipper(pointerStart.side, false);
    if (pointerStart?.plunger) { state.plungerHeld = false; state.plungerPower = 0; }
    pointerStart = null;
  });

  return {
    state,
    // Called once per frame: plunger power charges while held, ping-ponging at full draw
    // so timing the release is the skill shot.
    update(dt) {
      if (!state.plungerHeld) return;
      state.plungerPower += dt * 1.15;
      if (state.plungerPower > 1) state.plungerPower = 2 - state.plungerPower;
      if (state.plungerPower < 0) state.plungerPower = -state.plungerPower;
    },
  };
}
