// input.js — pointer and keyboard plumbing. The game logic lives in main.js;
// this module only translates events into canvas coordinates and key names.

export function attachPointer(canvas, onTap) {
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    onTap(x, y);
  });
}

export function attachKeyboard(onKey) {
  window.addEventListener('keydown', (event) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '];
    if (keys.includes(event.key)) event.preventDefault();
    onKey(event.key);
  });
}
