import { asset } from './asset.js';
import { isAccel } from './accel.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pad = n => String(n).padStart(2, '0');
const easing = 'cubic-bezier(.38,.04,.15,1)';

// The stationary halves sit below one double-sided leaf. Both faces reuse the
// same object-fit/crop as the base photos so the edges meet at the spine.
function turnPage(host, from, to, direction) {
  const duration = 960;
  const leaf = document.createElement('div');
  leaf.className = direction > 0 ? 'leaf' : 'leaf reverse';
  leaf.setAttribute('aria-hidden', 'true');
  leaf.style.setProperty('--turn-time', duration + 'ms');
  for (const image of [from, to]) {
    const face = document.createElement('div');
    face.className = 'leaf-face';
    const copy = image.cloneNode();
    copy.loading = 'eager';
    face.append(copy);
    leaf.append(face);
  }
  host.append(leaf);
  from.style.clipPath = direction > 0 ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)';
  const perspective = Math.max(950, host.clientWidth * 2);
  leaf.style.perspective = perspective + 'px';
  // Animate the two sides separately: WebKit can composite the mirrored back
  // on top of the front when a 3D container also clips its children.
  const side = (half, angle) => ({
    offset: half, transform: `rotateY(${direction * angle}deg)`,
  });
  const timing = { duration, easing, fill: 'both' };
  const front = leaf.firstElementChild.animate([
    side(0, 0), side(.5, -90), { ...side(1, -90), visibility: 'hidden' },
  ], timing);
  const back = leaf.lastElementChild.animate([
    { ...side(0, 90), visibility: 'hidden' }, side(.5, 90), side(1, 0),
  ], timing);
  return { motion: back, stop() { front.cancel(); back.cancel(); leaf.remove(); } };
}

function twist(from, to, direction) {
  // Keep the incoming image covered at both ends of the turn.
  const exit = from.animate([
    { transform: 'none', opacity: 1 },
    { transform: `scale(1.38) rotate(${-direction * 16}deg)`, opacity: 0 },
  ], { duration: 760, easing, fill: 'forwards' });
  const enter = to.animate([
    { transform: `rotate(${direction * 12}deg) scale(1.45)` },
    { transform: 'none' },
  ], { duration: 960, easing });
  return { motion: enter, stop() { exit.cancel(); enter.cancel(); } };
}

function fade(from, duration = 350) {
  const motion = from.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing: 'ease-in-out', fill: 'forwards' });
  return { motion, stop: () => motion.cancel() };
}

export function createAlbum(root, items, { effect = 'book', onChange } = {}) {
  const host = root.querySelector('.album');
  const pager = root.querySelector('.pager');
  const controls = (type, label) => `<button class="round ${type}" type="button" aria-label="${label}">
    <svg class="icon" aria-hidden="true"><use href="#arrow"/></svg>
  </button>`;
  pager.innerHTML = `
    <span class="counter" aria-hidden="true"><span></span><i class="meter"></i><span>${pad(items.length)}</span></span>
    ${controls('prev', 'Назад')}${controls('next', 'Вперёд')}
    <span class="sr-only" aria-live="polite" aria-atomic="true"></span>`;
  let index = 0;
  let target = 0;
  let revision = 0;
  let finish;

  function label() {
    const item = items[index];
    pager.style.setProperty('--fraction', (index + 1) / items.length);
    pager.querySelector('.counter span').textContent = pad(index + 1);
    pager.querySelector('.sr-only').textContent = `${index + 1} из ${items.length}. ${item.name}`;
    host.querySelector(':scope > img').alt = item.name;
    onChange?.(item, index);
  }

  async function show(next, direction = Math.sign(next - index)) {
    const token = ++revision;
    target = (next + items.length) % items.length;
    if (index === target) return;
    const photo = new Image();
    photo.className = 'slide';
    if (items[target].small) {
      photo.sizes = host.firstElementChild.sizes;
      photo.srcset = `${asset(items[target].small)} 800w, ${asset(items[target].img)} 1600w`;
    }
    if (typeof items[target].crop === 'string') photo.style.objectPosition = items[target].crop;
    photo.src = asset(items[target].img);
    try {
      await photo.decode();
    } catch {
      if (token !== revision) return;
      target = index;
      pager.querySelector('.sr-only').textContent = 'Не удалось загрузить фотографию';
      return;
    }
    if (token !== revision) return;
    finish?.();
    const previous = host.firstElementChild;
    previous.setAttribute('aria-hidden', 'true');
    host.prepend(photo);
    const spin = effect === 'twist' || (effect === 'mixed' && (direction > 0 ? target : index) % 2 === 0);
    index = target;
    label();
    if (reduced.matches || !photo.animate) {
      previous.remove();
      return;
    }
    host.classList.add('turning');
    const { motion, stop } = isAccel() ? fade(previous) : effect === 'dissolve' ? fade(previous, 1550) :
      spin ? twist(previous, photo, direction) : turnPage(host, previous, photo, direction);
    finish = () => {
      motion.onfinish = null;
      stop();
      previous.remove();
      host.classList.remove('turning');
      finish = null;
    };
    motion.onfinish = finish;
  }

  const move = direction => show(target + direction, direction);
  pager.querySelector('.prev').addEventListener('click', () => move(-1));
  pager.querySelector('.next').addEventListener('click', () => move(1));
  root.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });

  // Do not intercept scrolling, pinching, or gestures on interactive controls.
  let start;
  root.addEventListener('pointerdown', event => {
    start = null;
    if (!event.isPrimary || event.button || event.target.closest('button, a, input')) return;
    start = event;
  });
  root.addEventListener('pointercancel', () => { start = null; });
  root.addEventListener('pointerup', event => {
    if (start?.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) move(dx < 0 ? 1 : -1);
  });
  label();
  return { show, next: () => move(1) };
}
