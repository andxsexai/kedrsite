import { asset } from './asset.js';

const SELECTOR = [
  '.hall-card',
  '.news-card',
  '.panel',
  '.plate-grid figure',
  '.taste-stage',
  '.frames figure',
  '.place figure',
  '.book figure',
  '.pdf-sheet',
  '.nav',
  '.facts li',
].join(',');

const PINES = [
  '/winter/pine-snow.png',
  '/winter/cedar-snow.png',
  '/winter/pine-a.png',
  '/winter/pine-c.png',
  '/winter/pine-d.png',
  '/winter/pine-e.png',
  '/winter/pine-f.png',
].map(asset);
const SNOWS = ['/winter/snow-cap.png', '/winter/snow-b.png', '/winter/snow-c.png'].map(asset);

const SLOTS = [
  { edge: 'top', left: '2%', top: '-38px', rot: -16, ox: '18%', oy: '82%' },
  { edge: 'top', left: '34%', top: '-32px', rot: 8, ox: '50%', oy: '88%' },
  { edge: 'top', left: '62%', top: '-36px', rot: 18, ox: '78%', oy: '80%' },
  { edge: 'left', left: '-28px', top: '8%', rot: -82, ox: '86%', oy: '22%' },
  { edge: 'left', left: '-24px', top: '48%', rot: -108, ox: '88%', oy: '70%' },
  { edge: 'right', right: '-26px', top: '12%', rot: 76, ox: '14%', oy: '24%' },
  { edge: 'right', right: '-22px', top: '52%', rot: 104, ox: '12%', oy: '68%' },
  { edge: 'bottom', left: '8%', bottom: '-30px', rot: 168, ox: '22%', oy: '18%' },
  { edge: 'bottom', left: '46%', bottom: '-26px', rot: -172, ox: '70%', oy: '16%' },
];

function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function pick(seed, salt, max) {
  return ((seed >>> (salt % 13)) + salt * 17) % max;
}

function frostMarkup(seed, compact) {
  const bits = [];
  const snowCount = compact ? 1 : 2 + (seed % 2);
  for (let i = 0; i < snowCount; i += 1) {
    const snow = SNOWS[(pick(seed, i + 2, SNOWS.length) + i) % SNOWS.length];
    const left = compact ? 10 : 6 + pick(seed, i + 4, 42);
    const width = compact ? 72 : 26 + pick(seed, i + 6, 16);
    const top = compact ? -12 : -26 - pick(seed, i + 1, 8);
    const drift = pick(seed, i + 8, 9) - 4;
    bits.push(`<img class="frost-snow frost-snow-${i}" src="${snow}" alt="" style="left:${left}%;width:${width}%;top:${top}px;--delay:${280 + i * 220}ms;--drift:${drift}px" />`);
  }

  const pineCount = compact ? 3 : 6 + (seed % 3);
  const used = new Set();
  for (let i = 0; i < pineCount; i += 1) {
    let slotIndex = pick(seed, i + 3, SLOTS.length);
    while (used.has(slotIndex)) slotIndex = (slotIndex + 1) % SLOTS.length;
    used.add(slotIndex);
    const slot = SLOTS[slotIndex];
    const pine = PINES[pick(seed, i + 5, PINES.length)];
    const rot = slot.rot + pick(seed, i + 7, 17) - 8;
    const scale = compact ? 0.62 + pick(seed, i + 9, 16) / 100 : 0.78 + pick(seed, i + 9, 34) / 100;
    const flip = pick(seed, i + 1, 2) ? -1 : 1;
    const size = compact ? 26 + pick(seed, i + 2, 8) : 22 + pick(seed, i + 2, 12);
    const pos = [
      slot.left ? `left:${slot.left}` : '',
      slot.right ? `right:${slot.right}` : '',
      slot.top ? `top:${slot.top}` : '',
      slot.bottom ? `bottom:${slot.bottom}` : '',
    ].filter(Boolean).join(';');
    bits.push(`<img class="frost-pine frost-${slot.edge}" src="${pine}" alt="" style="${pos};width:${size}%;--rot:${rot}deg;--flip:${flip};--scale:${scale};--ox:${slot.ox};--oy:${slot.oy};--delay:${180 + i * 140}ms;--wind:${2.1 + (i % 4) * 0.45}s;--amp:${2 + (i % 3)}px" />`);
  }
  bits.push('<div class="frost-veil"></div>');
  return bits.join('');
}

function growFrost(el) {
  const frost = el.querySelector('.frost');
  if (!frost) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const started = performance.now();
  const step = (now) => {
    if (!el.classList.contains('is-alive') && !el.matches(':hover')) {
      frost.style.setProperty('--spread', '0');
      return;
    }
    const spread = reduce ? 1 : Math.min(1, (now - started) / 1600);
    frost.style.setProperty('--spread', spread.toFixed(3));
    if (spread < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function dress(el, index) {
  if (el.dataset.frost === '1') return;
  el.dataset.frost = '1';
  el.classList.add('frost-host');
  const frost = document.createElement('div');
  frost.className = 'frost';
  frost.setAttribute('aria-hidden', 'true');
  const compact = el.matches('.nav, .facts li');
  const seed = hash(`${el.className}-${index}-${el.textContent.slice(0, 24)}`);
  frost.innerHTML = frostMarkup(seed, compact);
  el.appendChild(frost);
  el.addEventListener('pointerenter', () => {
    el.classList.add('is-alive');
    growFrost(el);
  });
  el.addEventListener('pointerleave', () => {
    el.classList.remove('is-alive');
    frost.style.setProperty('--spread', '0');
  });
  el.addEventListener('focusin', () => {
    el.classList.add('is-alive');
    growFrost(el);
  });
  el.addEventListener('focusout', () => {
    el.classList.remove('is-alive');
    frost.style.setProperty('--spread', '0');
  });
}

export function createFrostFrames() {
  const scan = () => document.querySelectorAll(SELECTOR).forEach((el, index) => dress(el, index));
  scan();
  const observer = new MutationObserver(scan);
  observer.observe(document.body, { childList: true, subtree: true });
}
