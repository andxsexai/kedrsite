import { brand, cats, formatPrice, halls, menu, news, signatures } from './data.js';
import { createCinemaBackground } from './scene.js';
import { createLivingCursor } from './cursor.js';
import { createBrandMark } from './mark3d.js';
import { createDishStage } from './dishstage.js';
import { createFrostFrames } from './frost.js';
import { createWindLife } from './wind.js';
import { createAccelerator } from './accel.js';
import { saveLead, trackVisit } from './store.js';
import { asset } from './asset.js';

const selected = new Set();
let currentCat = 'all';
const hallPhotos = [
  '/photos/winter-tree.jpg',
  '/photos/winter-window.jpg',
  '/photos/winter-entrance.jpg',
  '/photos/hall-green.jpg',
].map(asset);

trackVisit();
createAccelerator();
const cinema = document.getElementById('cinema');
if (cinema) createCinemaBackground(cinema);
createLivingCursor();
createBrandMark(document.getElementById('brand-mark'));
createBrandMark(document.getElementById('hero-mark'));
createFrostFrames();
createWindLife();

const navToggle = document.getElementById('nav-toggle');
navToggle?.addEventListener('click', () => {
  const open = document.body.classList.toggle('nav-open');
  navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
});
document.querySelectorAll('#site-nav a').forEach((link) => {
  link.addEventListener('click', () => {
    document.body.classList.remove('nav-open');
    navToggle?.setAttribute('aria-expanded', 'false');
    navToggle?.setAttribute('aria-label', 'Открыть меню');
  });
});

const bar = document.querySelector('.progress span');
window.addEventListener('scroll', () => {
  if (!bar) return;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
}, { passive: true });

const tasteStage = createDishStage(document.getElementById('dish-photo'));
let dishIndex = 0;
let exploded = false;

function currentDish() {
  return signatures[dishIndex];
}

function renderDish() {
  const dish = currentDish();
  const name = document.getElementById('dish-name');
  const text = document.getElementById('dish-text');
  const hand = document.getElementById('dish-hand');
  const parts = document.getElementById('dish-parts');
  const labels = document.getElementById('dish-labels');
  const explodeBtn = document.getElementById('dish-explode');
  if (name) name.textContent = dish.name;
  if (text) text.textContent = dish.text;
  if (hand) hand.textContent = exploded ? 'блюдо разобрано на части' : 'листайте блюда';
  tasteStage.setDish({
    ...dish,
    img: asset(dish.img),
    exploded: asset(dish.exploded),
    camera: asset(dish.camera),
  });
  tasteStage.setExploded(exploded);
  document.querySelector('.taste-stage')?.classList.toggle('is-open', exploded);
  const dishCanvas = document.getElementById('dish-photo');
  if (dishCanvas) dishCanvas.setAttribute('aria-label', dish.name);
  if (parts) {
    parts.innerHTML = dish.ingredients.map((part, index) => `
      <li class="${exploded ? 'open' : ''}" style="--i:${index}">
        <strong>${part.name}</strong><span>${part.note}</span>
      </li>
    `).join('');
  }
  if (labels) {
    labels.innerHTML = dish.ingredients.map((part) => `<span>${part.name}</span>`).join('');
  }
  if (explodeBtn) explodeBtn.textContent = exploded ? 'Собрать блюдо' : 'Разобрать состав';
}

renderDish();

document.getElementById('dish-next')?.addEventListener('click', () => {
  dishIndex = (dishIndex + 1) % signatures.length;
  exploded = false;
  renderDish();
});
document.getElementById('dish-prev')?.addEventListener('click', () => {
  dishIndex = (dishIndex - 1 + signatures.length) % signatures.length;
  exploded = false;
  renderDish();
});
document.getElementById('dish-explode')?.addEventListener('click', () => {
  exploded = !exploded;
  renderDish();
});

const menuFiles = [
  { id: 'main', label: 'Основное меню', file: '/menu/pdf/osnovnoe-menu.pdf' },
  { id: 'winter', label: 'Зима в Кедре', file: '/menu/pdf/zima-v-kedre.pdf' },
  { id: 'winter-short', label: 'Зима, вторая карта', file: '/menu/pdf/zima-v-kedre-korotkoe.pdf' },
  { id: 'kids', label: 'Детское меню', file: '/menu/pdf/detskoe-menu.pdf' },
  { id: 'tea', label: 'Чайная карта', file: '/menu/pdf/chaynaya-karta.pdf' },
].map((item) => ({ ...item, file: asset(item.file) }));
const menuTabs = document.getElementById('menu-tabs');
const menuPdf = document.getElementById('menu-pdf');
const menuOpen = document.getElementById('menu-open');
const menuDownload = document.getElementById('menu-download');

function showMenu(file) {
  if (menuPdf) menuPdf.src = file;
  if (menuOpen) menuOpen.href = file;
  if (menuDownload) menuDownload.href = file;
}

showMenu(menuFiles[0].file);

if (menuTabs) {
  menuFiles.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = item.label;
    button.dataset.file = item.file;
    if (index === 0) button.classList.add('active');
    button.addEventListener('click', () => {
      [...menuTabs.children].forEach((el) => el.classList.toggle('active', el === button));
      showMenu(item.file);
    });
    menuTabs.append(button);
  });
}

const catsEl = document.getElementById('cats');
const grid = document.getElementById('menu-grid');
if (catsEl && grid) {
  cats.forEach((cat) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = cat.label;
    button.dataset.cat = cat.id;
    if (cat.id === 'all') button.classList.add('active');
    button.addEventListener('click', () => {
      currentCat = cat.id;
      [...catsEl.children].forEach((el) => el.classList.toggle('active', el.dataset.cat === currentCat));
      renderMenu();
    });
    catsEl.append(button);
  });
}

function renderMenu() {
  if (!grid) return;
  const items = menu.filter((item) => currentCat === 'all' || item.cat === currentCat);
  grid.innerHTML = items.map((item) => `
    <article class="card">
      <img src="${asset(item.img)}" alt="${item.name}" loading="lazy" />
      <div class="card-body">
        <h3>${item.name}</h3>
        <p class="meta">${item.portion}${item.kcal ? ` · ${item.kcal} ккал` : ''}</p>
        <p>${item.text}</p>
        <p class="price">${formatPrice(item.price)}</p>
        <button type="button" data-id="${item.id}">${selected.has(item.id) ? 'В заказе' : 'В доставку'}</button>
      </div>
    </article>
  `).join('');
  grid.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.id;
      if (selected.has(id)) selected.delete(id);
      else selected.add(id);
      const names = menu.filter((item) => selected.has(item.id)).map((item) => item.name);
      const itemsField = document.querySelector('#delivery-form [name="items"]');
      if (itemsField) itemsField.value = names.join(', ');
      renderMenu();
    });
  });
}
renderMenu();

const newsGrid = document.getElementById('news-grid');
if (newsGrid) {
  newsGrid.innerHTML = news.map((item) => `
    <article class="news-card">
      <p class="tag">${item.tag} · ${item.date}</p>
      <h3>${item.title}</h3>
      <p>${item.text}</p>
    </article>
  `).join('');
}

const hallsEl = document.getElementById('halls');
if (hallsEl) {
  hallsEl.innerHTML = halls.map((item, index) => `
    <article class="hall-card">
      <img src="${hallPhotos[index % hallPhotos.length]}" alt="${item.name}" loading="lazy" />
      <div>
        <h3>${item.name}</h3>
        <p class="price">${item.seats}</p>
        <p>${item.note}</p>
      </div>
    </article>
  `).join('');
}

function toast(text) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.hidden = false;
  el.textContent = text;
  setTimeout(() => { el.hidden = true; }, 3200);
}

document.getElementById('delivery-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  saveLead({ type: 'доставка', ...Object.fromEntries(new FormData(event.target)) });
  event.target.reset();
  selected.clear();
  renderMenu();
  toast('Заявка на доставку записана в журнал');
});

document.getElementById('book-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  saveLead({ type: 'бронь', ...Object.fromEntries(new FormData(event.target)) });
  event.target.reset();
  toast('Бронь записана в журнал');
});

document.querySelectorAll('.plate-grid canvas[data-dish]').forEach((canvas) => {
  const stage = createDishStage(canvas);
  stage.setDish({
    img: asset(canvas.dataset.dish),
    camera: asset(canvas.dataset.camera),
    exploded: asset(canvas.dataset.exploded),
  });
});

document.title = `${brand.name} — ресторан и отель в сосновом бору Зайцево`;
