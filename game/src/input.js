// VOID HARVEST — keyboard + mouse, the only two controls the game needs.
// Tracks held keys, edge-triggered presses, and the mouse position in arena coordinates.

import { KEYS } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 480, y: 320, down: false, clicked: false, clickX: 0, clickY: 0 };
  // Screenshot autopilot override: shots.js steers through these instead of real input.
  const pilot = { axis: null, firing: false };

  function arenaPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  }
  function onKeyUp(event) { held.delete(event.code); }
  function onMouseMove(event) {
    const p = arenaPoint(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  }
  function onMouseDown(event) {
    const p = arenaPoint(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
    mouse.clickX = p.x;
    mouse.clickY = p.y;
  }
  function onMouseUp() { mouse.down = false; }
  function onBlur() { held.clear(); mouse.down = false; }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  function groupHeld(names) { return names.some((code) => held.has(code)); }
  function groupPressed(names) { return names.some((code) => pressed.has(code)); }

  return {
    mouse,
    setPilotAxis(axis) { pilot.axis = axis; },
    setPilotFiring(firing) { pilot.firing = firing; },
    axis() {
      if (pilot.axis) return pilot.axis;
      let x = 0;
      let y = 0;
      if (groupHeld(KEYS.left)) x -= 1;
      if (groupHeld(KEYS.right)) x += 1;
      if (groupHeld(KEYS.up)) y -= 1;
      if (groupHeld(KEYS.down)) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    firing() { return pilot.firing || mouse.down || groupHeld(KEYS.fire); },
    pressedStart() { return groupPressed(KEYS.start); },
    pressedPause() { return groupPressed(KEYS.pause); },
    pressedBomb() { return groupPressed(KEYS.bomb); },
    pressedKey(code) { return pressed.has(code); },
    pressedNumber(n) { return pressed.has(`Digit${n}`) || pressed.has(`Numpad${n}`); },
    consumeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    // Edge presses live for exactly one frame: the loop calls this after every update.
    endFrame() { pressed.clear(); mouse.clicked = false; },
  };
}
