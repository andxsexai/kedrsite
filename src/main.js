import { news, menu, formatPrice } from './data.js';
import { createAlbum } from './albums.js';
import { createMenu } from './menu.js';
import { createDishStage } from './dishstage.js';

import { createAccelerator } from './accel.js';
import { createForest } from './forest.js';
import { saveLead } from './store.js';
import { createPrivacy } from './privacy.js';
import { asset } from './asset.js';
import { createParallax } from './parallax.js';
import { createTabs } from './venue.js';

const nav = document.querySelector('.nav');
const toggle = document.getElementById('nav-toggle');
const links = [...nav.querySelectorAll('nav a[href^="#"]')];

function setNav(open) {
  document.body.classList.toggle('nav-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Закрыть навигацию' : 'Открыть навигацию');
}
toggle.addEventListener('click', () => {
  const open = !document.body.classList.contains('nav-open');
  setNav(open);
  if (open) links[0].focus({ preventScroll: true });
});
document.addEventListener('click', event => {
  if (!toggle.contains(event.target) && document.body.classList.contains('nav-open')) setNav(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('nav-open')) {
    setNav(false);
    toggle.focus();
  }
});
nav.addEventListener('focusout', event => {
  if (event.relatedTarget && !nav.contains(event.relatedTarget)) setNav(false);
});
matchMedia('(max-width: 940px)').addEventListener('change', () => setNav(false));

const updateHeader = () => nav.classList.toggle('scrolled', window.scrollY > 20);
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();
const navObserver = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    const anchor = links.find(link => link.hash === '#' + target.id);
    if (isIntersecting) anchor.setAttribute('aria-current', 'location');
    else anchor.removeAttribute('aria-current');
  }
}, { rootMargin: '-20% 0px -65% 0px' });
links.forEach(link => navObserver.observe(document.querySelector(link.hash)));

createAccelerator();

createTabs();

const specials = ['tuna-rolls', 'sterlet', 'eclair-crab', 'seafood', 'solyanka', 'trout', 'cherry-cake', 'honey-cake'];
createAlbum(document.querySelector('.specials'), specials.map(id => {
  const dish = menu.find(item => item.id === id);
  return {
    img: `/menu/album/${id}.webp`,
    name: `${dish.name}. ${dish.text}. ${dish.portion} — ${formatPrice(dish.price)}`,
  };
}));

const chapters = document.querySelectorAll('.beat');
createAlbum(document.getElementById('origin'), [
  { img: '/origin/roots.jpg', name: 'Корни в лесной почве' },
  { img: '/origin/sprout.jpg', name: 'Молодая сосна' },
  { img: '/origin/forest.jpg', name: 'Взрослый сосновый бор' },
  { img: '/photos/exterior.jpg', name: 'Фасад Кедра и Zaytsevo Country Club' },
], {
  onChange: (_, index) => chapters.forEach((chapter, i) => { chapter.hidden = i !== index; }),
});

createDishStage();


document.getElementById('news-grid').innerHTML = news.map(item => `
  <article class="news-card">
    <p class="tag">${item.tag} · ${item.date}</p>
    <h3>${item.title}</h3>
    <p>${item.text}</p>
  </article>
`).join('');

let toastTimer;
function toast(text) {
  const el = document.getElementById('toast');
  el.hidden = false;
  el.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4800);
}

for (const [id, type] of [['delivery-form', 'доставка'], ['book-form', 'бронь']]) {
  const form = document.getElementById(id);
  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      saveLead({ type, ...Object.fromEntries(new FormData(form)) });
      form.reset();
      toast('Заявка сохранена в журнале на этом устройстве.');
    } catch {
      toast('Не удалось сохранить заявку. Позвоните по номеру +7 (929) 979-53-54.');
    }
  });
}
createPrivacy();

createForest();
createParallax();
createMenu();
