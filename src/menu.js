import { asset } from './asset.js';

const files = [
  ['Основное меню', 'osnovnoe-menu'],
  ['Зима в Кедре', 'zima-v-kedre'],
  ['Зима в Кедре · вторая карта', 'zima-v-kedre-korotkoe'],
  ['Детское меню', 'detskoe-menu'],
  ['Чайная карта', 'chaynaya-karta'],
];

// The two A3 pages have the same four columns. These are the left edges
// in the 3400px-wide renders, measured at the whitespace between columns.
const leftEdges = [110, 908, 1704, 2495];
const sections = [
  'Закуски и салаты', 'Супы и горячее', 'Гарниры и десерты', 'Напитки',
  'Вино', 'Игристое и настойки', 'Крепкие напитки', 'Пиво и коктейли',
];

export function createMenu() {
  const viewer = document.getElementById('menu-viewer');
  const paper = document.getElementById('menu-paper');
  const zoom = document.getElementById('menu-zoom');
  const jump = document.getElementById('menu-section');
  const tabs = document.getElementById('menu-tabs');
  const frame = document.getElementById('menu-document');
  const sheet = viewer.querySelector('.menu-sheet');
  const mode = viewer.querySelector('.view-mode');
  const full = document.getElementById('menu-full');
  const link = document.getElementById('menu-open');
  const desktop = matchMedia('(min-width: 981px) and (pointer: fine)');
  full.hidden = !document.fullscreenEnabled || !sheet.requestFullscreen;

  function displayPDF(native) {
    frame.hidden = !native;
    paper.hidden = zoom.hidden = native;
    jump.hidden = native || !paper.classList.contains('spread');
    mode.textContent = native ? 'Для чтения' : 'Весь PDF';
    if (native) frame.src = link.href + '#view=FitH&navpanes=0';
    else frame.removeAttribute('src');
  }
  mode.addEventListener('click', () => displayPDF(frame.hidden));
  desktop.addEventListener('change', () => {
    mode.hidden = !desktop.matches || !navigator.pdfViewerEnabled;
    if (viewer.open && mode.hidden) displayPDF(false);
  });
  full.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await sheet.requestFullscreen();
    } catch { full.hidden = true; }
  });
  document.addEventListener('fullscreenchange', () => {
    full.setAttribute('aria-label', document.fullscreenElement ? 'Выйти из полноэкранного режима' : 'Во весь экран');
  });
  jump.innerHTML = sections.map(name => `<option>${name}</option>`).join('');
  tabs.innerHTML = files.map(([name, slug]) => {
    const file = asset(`/menu/pdf/${slug}.pdf`);
    return `
      <div class="menu-row">
        <a class="open-pdf" href="${file}" target="_blank" rel="noopener" aria-haspopup="dialog">
          <span>${name}</span><small>PDF</small>
          <svg class="icon" aria-hidden="true"><use href="#arrow"/></svg>
        </a>
        <a class="download" href="${file}" download aria-label="Скачать «${name}»">
          <svg class="icon" aria-hidden="true"><use href="#download"/></svg>
        </a>
      </div>`;
  }).join('');

  function setZoom(enlarged) {
    paper.classList.toggle('enlarged', enlarged);
    zoom.setAttribute('aria-pressed', String(enlarged));
    zoom.setAttribute('aria-label', enlarged ? 'Уменьшить' : 'Увеличить');
  }

  function openMenu([name, slug], url) {
    document.getElementById('menu-title').textContent = name;
    link.href = url;
    const wide = slug === 'osnovnoe-menu';
    jump.hidden = !wide;
    jump.selectedIndex = 0;
    paper.classList.toggle('spread', wide);
    setZoom(false);
    const pages = (wide ? sections : [name]).map((label, i) => {
      const column = document.createElement('div');
      const image = new Image();
      image.alt = label;
      image.src = asset(`/menu/preview/${slug}-${Math.floor(i / 4) + 1}.webp`);
      if (wide) {
        image.width = 3400;
        image.height = 2405;
        image.style.marginLeft = -100 * leftEdges[i % 4] / 792 + '%';
      }
      column.append(image);
      return column;
    });
    paper.replaceChildren(...pages);
    mode.hidden = !desktop.matches || !navigator.pdfViewerEnabled;
    displayPDF(!mode.hidden);
    viewer.showModal();
    paper.scrollTo(0, 0);
  }

  function bind(entry, file) {
    entry.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer.showModal) return;
      event.preventDefault();
      openMenu(file, entry.href);
    });
  }
  bind(document.querySelector('.menu-link'), files[0]);
  tabs.querySelectorAll('.open-pdf').forEach((entry, i) => bind(entry, files[i]));
  jump.addEventListener('change', () => {
    paper.scrollTo(0, paper.children[jump.selectedIndex].offsetTop);
  });
  paper.addEventListener('scroll', () => {
    if (jump.hidden) return;
    const current = [...paper.children].findIndex(item => item.offsetTop + item.offsetHeight > paper.scrollTop + 32);
    if (current !== -1 && paper.children[current].offsetTop !== paper.children[jump.selectedIndex].offsetTop) {
      jump.selectedIndex = current;
    }
  }, { passive: true });
  function toggleZoom(event) {
    // Preserve the point under the finger, even when the grid changes columns.
    const target = event.target.closest('img')?.parentElement || paper.children[jump.selectedIndex];
    const before = target.getBoundingClientRect();
    const click = event.target.tagName === 'IMG';
    const x = click ? (event.clientX - before.left) / before.width : .5;
    const y = click ? (event.clientY - before.top) / before.height : Math.max(0, (paper.scrollTop - target.offsetTop) / before.height);
    setZoom(!paper.classList.contains('enlarged'));
    paper.scrollTo(
      target.offsetLeft + target.offsetWidth * x - paper.clientWidth / 2,
      target.offsetTop + target.offsetHeight * y - (click ? paper.clientHeight / 2 : 0),
    );
  }
  zoom.addEventListener('click', toggleZoom);
  paper.addEventListener('click', event => {
    if (event.target.matches('img')) toggleZoom(event);
  });
  document.getElementById('menu-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => {
    if (document.fullscreenElement === sheet) document.exitFullscreen().catch(() => {});
    frame.removeAttribute('src');
    paper.replaceChildren();
  });
}
