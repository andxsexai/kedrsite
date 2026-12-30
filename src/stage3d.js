export function createStageDepth() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const accel = document.documentElement.classList.contains('accel');
  if (reduce || accel) return;

  window.__kedrLook = { x: 0, y: 0 };

  const clear = (except) => {
    document.querySelectorAll('.frost-host.is-tilted').forEach((el) => {
      if (el === except) return;
      el.classList.remove('is-tilted');
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
    });
  };

  document.addEventListener('pointermove', (event) => {
    const host = event.target.closest?.('.frost-host');
    window.__kedrLook = {
      x: (event.clientX / window.innerWidth - 0.5) * 2,
      y: (event.clientY / window.innerHeight - 0.5) * 2,
    };
    if (!host || host.matches('.nav, .facts li')) {
      clear(null);
      return;
    }
    const rect = host.getBoundingClientRect();
    const x = (event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const y = (event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    clear(host);
    host.classList.add('is-tilted');
    host.style.setProperty('--ry', `${(x * 11).toFixed(2)}deg`);
    host.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
  }, { passive: true });

  document.addEventListener('pointerleave', () => clear(null));
}
