import { signatures } from './data.js';
import { createAlbum, reduced } from './albums.js';
import { isAccel } from './accel.js';
import { asset } from './asset.js';

export function createDishStage() {
  const root = document.getElementById('taste');
  const stage = root.querySelector('.taste-stage');
  const button = document.getElementById('dish-explode');
  const parts = document.getElementById('dish-parts');
  const choices = root.querySelector('.plate-grid');
  let current;

  choices.innerHTML = signatures.map(dish => `
    <button type="button">
      <img src="${asset(dish.thumb || '/dishes/thumb/' + dish.id + '.webp')}" alt="" loading="lazy" />
      <span>${dish.name}</span>
    </button>
  `).join('');

  // The three views are photographic planes, so perspective can be handled by
  // the compositor without keeping a separate renderer alive for every dish.
  const detail = new Image();
  detail.className = 'dish-detail';
  detail.alt = '';
  stage.append(detail);

  function setExploded(open) {
    parts.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Собрать блюдо' : 'Разобрать состав';
    stage.classList.toggle('expanded', open);
    if (open) {
      detail.src = asset(current.exploded);
      detail.alt = 'Ингредиенты блюда «' + current.name + '»';
    } else {
      detail.alt = '';
    }
  }

  const album = createAlbum(root, signatures, {
    effect: 'twist',
    onChange(dish, index) {
      current = dish;
      stage.classList.remove('zoom', 'camera');
      setExploded(false);
      document.getElementById('dish-name').textContent = dish.name;
      document.getElementById('dish-text').textContent = dish.text;
      parts.innerHTML = dish.ingredients.map((part, i) => `
        <li style="--i:${i}"><strong>${part.name}</strong><span>${part.note}</span></li>
      `).join('');
      [...choices.children].forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
    },
  });
  [...choices.children].forEach((el, i) => el.addEventListener('click', () => album.show(i)));
  button.addEventListener('click', () => setExploded(parts.hidden));

  const cards = document.querySelectorAll('.plate-grid button, .drink-grid button, .specials .album, .taste-stage');
  for (const card of cards) {
    let frame;
    function move(event) {
      if (reduced.matches || isAccel() || !event.isPrimary) return;
      if (!card.classList.contains('zoom')) {
        card.classList.add('zoom');
        if (card === stage && current.camera && parts.hidden) {
          detail.src = asset(current.camera);
          detail.decode().then(() => {
            if (stage.classList.contains('zoom') && parts.hidden) stage.classList.add('camera');
          }).catch(() => {});
        }
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.setProperty('--ry', x * 12 + 'deg');
        card.style.setProperty('--rx', -y * 10 + 'deg');
        card.style.setProperty('--focus', (50 + x * 68) + '% ' + (50 + y * 68) + '%');
      });
    }
    function reset() {
      cancelAnimationFrame(frame);
      card.classList.remove('zoom', 'camera');
    }
    card.addEventListener('pointerdown', move, { passive: true });
    card.addEventListener('pointermove', move, { passive: true });
    card.addEventListener('pointerleave', reset);
    card.addEventListener('pointercancel', reset);
    card.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') reset(); });
  }
}
