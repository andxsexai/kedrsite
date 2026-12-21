const KEY = 'kedr-accel';

export function isAccel() {
  return document.documentElement.classList.contains('accel');
}

function paintButton(on) {
  const button = document.getElementById('accel-toggle');
  if (!button) return;
  button.setAttribute('aria-pressed', on ? 'true' : 'false');
  button.textContent = on ? 'Ускоритель вкл.' : 'Ускоритель';
}

export function setAccel(on) {
  document.documentElement.classList.toggle('accel', on);
  paintButton(on);
}

export function createAccelerator() {
  const saved = localStorage.getItem(KEY);
  const auto = saved == null && (
    window.matchMedia('(pointer: coarse)').matches
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || (navigator.hardwareConcurrency || 8) <= 4
    || Boolean(navigator.connection?.saveData)
  );
  setAccel(saved === '1' || auto);

  document.getElementById('accel-toggle')?.addEventListener('click', () => {
    const next = !isAccel();
    localStorage.setItem(KEY, next ? '1' : '0');
    setAccel(next);
    window.location.reload();
  });
}
