import { reduced } from './albums.js';
import { isAccel } from './accel.js';
import './winter.css';

const still = () => document.hidden || reduced.matches || isAccel();

// Only paint where the fabric is visible. The cursor leads a short, fading
// trail of brushed fibres, with an occasional larger water highlight.
export function brushVelvet(layer, ripple) {
  let x, y, tx, ty, frame, last = 0, ring = 0;
  function follow(now) {
    frame = 0;
    if (still()) return;
    const dx = tx - x, dy = ty - y;
    x += dx * .19;
    y += dy * .19;
    if (Math.hypot(dx, dy) < 1) return;
    if (now - last > 38) {
      last = now;
      const stroke = document.createElement('i');
      stroke.className = 'brushed';
      stroke.style.left = x + 'px';
      stroke.style.top = y + 'px';
      stroke.style.rotate = Math.atan2(dy, dx) + 'rad';
      layer.append(stroke);
      setTimeout(() => stroke.remove(), 860);
      if (now - ring > 290) {
        ring = now;
        ripple(layer, x, y, .21);
      }
    }
    frame = requestAnimationFrame(follow);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    x = undefined;
  }
  window.addEventListener('pointermove', event => {
    if (still() || !event.isPrimary ||
        event.target.closest('button,a,dialog,input,form,.album,figure,.taste-stage,#winter-sea,.nav')) return stop();
    const cover = event.target.closest('.stage');
    if (cover && (innerWidth <= innerHeight
      ? event.clientY < cover.getBoundingClientRect().top + cover.clientHeight * .56
      : event.clientX > innerWidth * .4)) return stop();
    tx = event.clientX;
    ty = event.clientY;
    if (x == null || Math.hypot(tx - x, ty - y) > 320) { x = tx; y = ty; }
    if (!frame) frame = requestAnimationFrame(follow);
  }, { passive: true });
  window.addEventListener('scroll', stop, { passive: true });
  document.documentElement.addEventListener('pointerleave', stop);
}

function crystals(width, height) {
  const film = document.createElement('canvas');
  film.width = width;
  film.height = height;
  const g = film.getContext('2d');
  const edge = g.createRadialGradient(width/2, height/2, 0, width/2, height/2, width * .58);
  edge.addColorStop(0, '#b8dbf03a');
  edge.addColorStop(.58, '#b6d6ef70');
  edge.addColorStop(1, '#e1faffdd');
  g.fillStyle = edge;
  g.fillRect(0, 0, width, height);
  g.strokeStyle = '#f6ffff69';
  g.lineWidth = .85;
  // Dendrites are drawn once, then revealed by a travelling radial mask.
  function branch(x, y, length, angle) {
    const dx = Math.cos(angle) * length, dy = Math.sin(angle) * length;
    g.moveTo(x, y);
    g.lineTo(x + dx, y + dy);
    if (length < 6) return;
    for (const sign of [-1, 1]) {
      for (const t of [.43, .73]) {
        branch(x + t * dx, y + t * dy, length * (.26 + Math.random() * .15), angle + sign * .85);
      }
    }
  }
  for (let i = 0; i < width * .45; i++) {
    const x = Math.random() * width, y = Math.random() * height;
    const rim = 1 - 2 * Math.min(x/width, 1-x/width, y/height, 1-y/height);
    const size = 1 + rim ** 4 * (10 + Math.random() * width * .04);
    g.beginPath();
    for (let n = 0; n < 6; n++) branch(x, y, size, i + n * Math.PI / 3);
    g.stroke();
  }
  return film;
}

export function createWinter(host) {
  const canvas = host.querySelector('canvas');
  const flakes = Array.from({ length: 108 }, () => ({
    x: Math.random(), y: Math.random(), size: .65 + Math.random() * 2.3,
  }));
  let g, film, frame, origin, start, touched;
  function stop() {
    cancelAnimationFrame(frame);
    canvas.hidden = true;
    frame = 0;
  }
  function render(now) {
    if (still() || now - touched > 4500) return stop();
    const { width, height } = canvas;
    const age = Math.max(0, now - start - 135);
    const radius = Math.max(1, age / 2200 * width * 1.24);
    const opacity = Math.min(1, age / 600, (4500 - now + touched) / 1700);
    g.clearRect(0, 0, width, height);
    g.drawImage(film, 0, 0);
    g.fillStyle = '#f7ffff';
    for (const flake of flakes) {
      const y = (flake.y * height + age * flake.size * .032) % height;
      const x = flake.x * width + Math.sin(age * .001 + flake.y * 45) * 11;
      g.beginPath();
      g.arc(x, y, flake.size, 0, Math.PI * 2);
      g.fill();
    }
    const mask = g.createRadialGradient(origin.x, origin.y, radius * .55, origin.x, origin.y, radius);
    mask.addColorStop(0, 'black');
    mask.addColorStop(1, 'transparent');
    g.globalCompositeOperation = 'destination-in';
    g.globalAlpha = opacity;
    g.fillStyle = mask;
    g.fillRect(0, 0, width, height);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    canvas.hidden = false;
    frame = requestAnimationFrame(render);
  }
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); }).observe(host);
  document.addEventListener('visibilitychange', stop);
  return event => {
    if (still()) return;
    touched = performance.now();
    if (frame) return;
    const r = host.getBoundingClientRect();
    const width = Math.min(1200, Math.round(r.width * devicePixelRatio));
    if (!film || canvas.width !== width) {
      canvas.width = width;
      canvas.height = Math.round(width * 9 / 16);
      g = canvas.getContext('2d');
      if (!g) return;
      film = crystals(canvas.width, canvas.height);
    }
    origin = { x: (event.clientX - r.left) * width / r.width, y: (event.clientY - r.top) * canvas.height / r.height };
    start = touched;
    frame = requestAnimationFrame(render);
  };
}
