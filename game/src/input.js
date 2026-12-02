// Keyboard + mouse state, kept in one place so the game loop never touches
// DOM events directly. WASD/arrows move, mouse aims, hold click or Space to
// fire, Shift or right-click to dash, R restarts, M mutes, P pauses.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 640, y: 400, down: false, rightDown: false };
  const pressed = new Set(); // edge-triggered keys, consumed by the loop

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 800,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    const k = e.key.toLowerCase();
    if (!e.repeat) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => { keys.clear(); mouse.down = false; });

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    mouse.x = p.x; mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    mouse.x = p.x; mouse.y = p.y;
    if (e.button === 0) mouse.down = true;
    if (e.button === 2) { mouse.rightDown = true; pressed.add('dash'); }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
    if (e.button === 2) mouse.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    keys, mouse,
    axis() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len };
    },
    firing() { return mouse.down || keys.has(' '); },
    // True once per physical press; the loop clears it every frame.
    wasPressed(name) { return pressed.has(name); },
    consume(name) { pressed.delete(name); },
    endFrame() { pressed.clear(); },
  };
}
