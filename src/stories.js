import { asset } from './asset.js';
import './stories.css';
const url = (f) => asset('/stories/' + f);
const image = (id) =>
  typeof id === 'number' ? url(id + '.webp') : asset('/' + id);
const cone = '<img class="cedar-icon" src="' + url('cone.png') + '" alt="">';
const arrows =
  '<button aria-label="Предыдущая фотография">←</button><output></output><button aria-label="Следующая фотография">→</button>';
const pdf =
  '<a class="deck" href="' +
  url('Kedr-Zaytsevo.pdf') +
  '" download="Кедр-Зайцево.pdf">Скачать презентацию <small>PDF · 6,6 МБ</small><svg class="icon"><use href="#download"/></svg></a>';
const halls = [
  [
    'Основной зал',
    'До 100 гостей',
    'Круглые столы, панорамные окна и пять экранов.',
    12,
    'photos/hall-pine.jpg',
    'photos/hall-screens.jpg',
    13,
    5,
  ],
  [
    'Голубой зал',
    'До 40 гостей',
    'Для завтраков, семейных встреч и детских праздников.',
    'forest/k7.webp',
  ],
  [
    'VIP-зал',
    'До 20 гостей',
    'Один стол у окон с видом на пруд и сосны.',
    'forest/kvip.webp',
    15,
  ],
  [
    'Шатёр',
    'До 100 гостей',
    'Для летнего банкета в сосновом бору.',
    'forest/k8.webp',
  ],
];
const albums = [
  [
    'restaurant',
    [13, 14, 'photos/table-window.jpg', 12, 2, 15, 'photos/hall-screens.jpg'],
  ],
  ['hotel', [11, 8, 10, 9, 'events/entrance.webp']],
  ['wedding', [7, 1, 6, 4, 5]],
];
const movies = [
  [8, 'Лето в Зайцево', '0:30'],
  [0, 'Зимний вечер', '0:25'],
  [1, 'Среди сосен', '0:15'],
  [2, 'На столе', '0:07'],
  [3, 'У воды', '0:10'],
  [7, 'По территории', '0:24'],
];
const make = (tag, cls, html) => {
  const a = document.createElement(tag);
  a.className = cls;
  a.innerHTML = html;
  return a;
};
export function createStories(swipe) {
  const hall = document.querySelector('#halls');
  hall.className = 'rooms';
  hall.innerHTML =
    '<div class="room-tabs">' +
    halls.map((h) => '<button>' + h[0] + '</button>').join('') +
    '</div><div class="room-scene">' +
    halls
      .map(
        (h) =>
          '<img loading="lazy" alt="' + h[0] + '" src="' + image(h[3]) + '">',
      )
      .join('') +
    '<button class="room-info" aria-expanded="false" aria-controls="room-note">' +
    cone +
    ' О зале</button><aside id="room-note" hidden></aside></div>' +
    pdf;
  const info = hall.querySelector('.room-info'),
    note = hall.querySelector('aside');
  function reveal(open) {
    info.setAttribute('aria-expanded', open);
    note.hidden = !open;
  }
  let room = 0;
  function choose(i) {
    room = (i + halls.length) % halls.length;
    reveal(false);
    const [name, n, copy] = halls[room];
    note.innerHTML =
      '<button aria-label="Закрыть описание">×</button><h3>' +
      name +
      '</h3><strong>' +
      n +
      '</strong><p>' +
      copy +
      '</p>';
    note.firstChild.onclick = () => reveal(false);
    hall.querySelectorAll('.room-tabs button').forEach((b, j) => {
      b.setAttribute('aria-pressed', j === room);
      b.onclick = () => choose(j);
    });
    hall.querySelectorAll('.room-scene>img').forEach((p, j) => {
      p.classList.toggle('on', j === room);
      p.setAttribute('aria-hidden', j !== room);
    });
  }
  info.onclick = () => reveal(note.hidden);
  hall.onkeydown = (e) => {
    if (e.key === 'Escape') reveal(false);
    if (e.key === 'ArrowRight') choose(room + 1);
    if (e.key === 'ArrowLeft') choose(room - 1);
  };
  document.addEventListener('click', (e) => {
    if (!hall.contains(e.target)) reveal(false);
  });
  swipe(hall, (d) => choose(room + d));
  choose(0);
  const box = make(
    'dialog',
    'cinema',
    '<button class="dismiss" aria-label="Закрыть">×</button><div></div>',
  );
  document.body.append(box);
  const body = box.lastChild;
  box.firstChild.onclick = () => box.close();
  box.onclick = (e) => {
    if (e.target === box) box.close();
  };
  box.onclose = () => {
    box.querySelector('video')?.pause();
    body.replaceChildren();
    box.onkeydown = null;
  };
  function gallery(parent, photos, label, full = false, start = 0) {
    let pos = start;
    parent.innerHTML =
      '<button class="view-photo" aria-label="Увеличить фото"><img alt="" loading="lazy"></button><div class="story-arrows">' +
      arrows +
      '</div>';
    const pic = parent.querySelector('img'),
      counter = parent.querySelector('output'),
      [open, back, next] = parent.querySelectorAll('button');
    function move(d) {
      pos = (pos + photos.length + d) % photos.length;
      pic.src = image(photos[pos]);
      pic.alt = label + ' · ' + (pos + 1);
      counter.textContent = pos + 1 + ' / ' + photos.length;
      parent
        .querySelectorAll('.strip button')
        .forEach((b, i) => b.setAttribute('aria-pressed', i === pos));
    }
    if (full) {
      open.setAttribute('aria-label', 'Дальше');
      open.onclick = () => move(1);
      parent.lastChild.hidden = photos.length === 1;
    } else {
      open.onclick = () => expand(photos, label, pos);
      const strip = make(
        'div',
        'strip',
        photos
          .map(
            (id, i) =>
              '<button aria-label="' +
              label +
              ', фото ' +
              (i + 1) +
              '"><img loading="lazy" alt="" src="' +
              image(id) +
              '"></button>',
          )
          .join(''),
      );
      parent.append(strip);
      Array.from(strip.children).forEach(
        (b, i) => (b.onclick = () => move(i - pos)),
      );
    }
    back.onclick = () => move(-1);
    next.onclick = () => move(1);
    const keys = (e) => {
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'ArrowRight') move(1);
    };
    if (full) box.onkeydown = keys;
    else parent.onkeydown = keys;
    swipe(open, move);
    move(0);
  }
  function expand(photos, label, i = 0) {
    box.className = 'cinema photos';
    gallery(body, photos, label, true, i);
    box.setAttribute('aria-label', label);
    box.showModal();
  }
  albums.forEach(([id, photos]) => {
    let fig = document.querySelector('#' + id + ' figure');
    fig.className = 'story';
    gallery(fig, photos, document.querySelector('#' + id + '-tab').textContent);
  });
  const films = make(
    'section',
    'films section',
    '<p class="eyebrow">Видеогалерея</p><h2>Прогулка по «Кедру»</h2><div>' +
      movies
        .map(
          ([id, n, t]) =>
            '<button><img loading="lazy" src="' +
            (id
              ? url('poster' + id + '.webp')
              : asset('/forest/k-poster.jpg')) +
            '" alt=""><i>▶</i><span>' +
            n +
            '</span><small>' +
            t +
            '</small></button>',
        )
        .join('') +
      '</div>',
  );
  document.querySelector('#place').after(films);
  films.querySelectorAll('button').forEach(
    (b, i) =>
      (b.onclick = () => {
        let [id, n] = movies[i];
        box.className = 'cinema';
        box.setAttribute('aria-label', n);
        let v = make('video', '', '');
        v.src = id ? url('clip' + id + '.mp4') : asset('/forest/kedr-film.mp4');
        v.controls = true;
        v.playsInline = true;
        v.muted = true;
        v.setAttribute('aria-label', n);
        v.poster = b.firstChild.src;
        body.replaceChildren(v);
        box.showModal();
        v.play().catch(() => {});
      }),
  );
  const groups = [
    ...halls.slice(0, 3).map(([name, n, c, ...photos]) => [name, photos]),
    [
      'Пруд и свадьба',
      [0, 16, 3, 7, 4, 6, 'photos/wedding-pond.jpg', 'events/sparks.webp'],
    ],
  ];
  const grid = document.querySelector('.moments');
  grid.innerHTML =
    '<p class="eyebrow">Фотогалерея</p><h2>Залы и пруд</h2><div>' +
    groups
      .map(
        ([name, photos]) =>
          '<button><img loading="lazy" src="' +
          image(photos[0]) +
          '" alt=""><span>' +
          name +
          '</span><small>' +
          photos.length +
          ' фото</small></button>',
      )
      .join('') +
    '</div>';
  grid
    .querySelectorAll('button')
    .forEach((b, i) => (b.onclick = () => expand(groups[i][1], groups[i][0])));
}
