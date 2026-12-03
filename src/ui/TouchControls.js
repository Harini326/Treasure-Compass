/**
 * Responsive virtual touch controls overlay for mobile and tablet viewports.
 * Feeds the existing InputManager and Game actions cleanly without interfering
 * with desktop keyboard/mouse play.
 */
export function attachTouchControls(container, game) {
  if (typeof document === 'undefined' || !container) {
    return { destroy: () => {} };
  }

  const overlay = document.createElement('div');
  overlay.id = 'touch-controls';
  overlay.setAttribute('aria-label', 'On-screen touch controls');
  overlay.innerHTML = `
    <div class="touch-dpad">
      <button type="button" class="touch-btn dpad-up" data-key="w" aria-label="Move Up">▲</button>
      <button type="button" class="touch-btn dpad-left" data-key="a" aria-label="Move Left">◀</button>
      <button type="button" class="touch-btn dpad-right" data-key="d" aria-label="Move Right">▶</button>
      <button type="button" class="touch-btn dpad-down" data-key="s" aria-label="Move Down">▼</button>
    </div>
    <div class="touch-actions">
      <button type="button" class="touch-btn action-dig" data-key="e" aria-label="Dig">DIG</button>
      <button type="button" class="touch-btn action-slash" data-action="slash" aria-label="Slash">HIT</button>
      <button type="button" class="touch-btn action-dash" data-key="shift" aria-label="Dash">DASH</button>
    </div>
  `;

  container.appendChild(overlay);

  const cleanups = [];
  const buttons = overlay.querySelectorAll('.touch-btn');
  for (const btn of buttons) {
    const key = btn.getAttribute('data-key');
    const action = btn.getAttribute('data-action');

    const onDown = (e) => {
      e.preventDefault();
      if (key) {
        game.inputManager.setKey(key, true);
      } else if (action === 'slash') {
        game._performPlayerAttack?.();
      }
    };
    const onUp = (e) => {
      e.preventDefault();
      if (key) {
        game.inputManager.setKey(key, false);
      }
    };

    btn.addEventListener('pointerdown', onDown);
    btn.addEventListener('pointerup', onUp);
    btn.addEventListener('pointercancel', onUp);
    btn.addEventListener('pointerleave', onUp);
    cleanups.push(() => {
      btn.removeEventListener('pointerdown', onDown);
      btn.removeEventListener('pointerup', onUp);
      btn.removeEventListener('pointercancel', onUp);
      btn.removeEventListener('pointerleave', onUp);
    });
  }

  return {
    destroy: () => {
      cleanups.forEach((fn) => fn());
      overlay.remove();
    },
  };
}
