import { reduced } from './albums.js';
import { isAccel } from './accel.js';

export function createParallax() {
  const nodes = [...document.querySelectorAll('[data-parallax]')];
  if (!nodes.length) return;
  let frame = 0;
  const hero = document.querySelector('.kw') || document.querySelector('.stage');
  const cinema = document.getElementById('cinema');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  let x = 0, target = 0;
  if (!hero) return;

  const update = () => {
    frame = 0;
    const height = window.innerHeight || 1;
    const staticMode = reduced.matches || isAccel();
    x += (target - x) * .095;
    nodes.forEach((el) => {
      const depth = Number(el.dataset.parallax) || 0.08;
      if (staticMode) return el.style.removeProperty('translate');
      const rect = el.parentElement.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > height + 80) return;
      if (hero.contains(el)) return;
      const center = rect.top + (rect.height - height) / 2;
      const limit = rect.height * .055;
      const y = Math.max(-limit, Math.min(limit, -center * depth));
      el.style.translate = `0px ${y.toFixed(1)}px`;
      if (cinema && el.classList.contains('hero-art')) cinema.style.translate = el.style.translate;
    });
    if (!staticMode && Math.abs(x - target) > .005) request();
  };

  const request = () => {
    if (frame) return;
    frame = requestAnimationFrame(update);
  };

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  if (hero.classList.contains('stage')) {
    hero.addEventListener('pointermove', event => {
      if (!pointer.matches || event.pointerType !== 'mouse' || reduced.matches || isAccel()) return;
      target = event.clientX / innerWidth * 2 - 1;
      request();
    });
    hero.addEventListener('pointerleave', () => { target = 0; request(); });
  }
  reduced.addEventListener('change', request);
  document.querySelector('[role=tablist]').addEventListener('click', request);
  update();
}
