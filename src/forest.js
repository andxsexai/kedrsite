import { createStories } from './stories.js';
import { startCover } from './cover.js';
import './forest.css';
import { asset } from './asset.js';
const $ = (s) => document.querySelector(s),
  el = (tag, c, html = '') => {
    let e = document.createElement(tag);
    e.className = c;
    e.innerHTML = html;
    return e;
  };
const base = asset('/forest/');
const file = (id) => base + 'k' + id + '.webp';
export function createForest() {
  const old = $('.stage'),
    light = () =>
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('accel');
  if (!old || $('.kw')) return;
  const hero = el(
    'section',
    'kw',
    `
<div class="kw-shot"></div>
<div class="kw-word"><div class="kw-kicker">Зайцево　 ✧　 ресторан и отель</div>
<h1>КЕДР</h1><div class="kw-script">В гостях у леса</div>
<div class="kw-links"><a href="#book">Забронировать стол</a><a class="menu-link" href="${asset('/menu/pdf/osnovnoe-menu.pdf')}">Меню</a></div></div>
<div class="kw-foot"><a href="https://yandex.ru/maps/-/CCUVyNcJ9D">Сосновая, 3　 ·　 12:00–24:00</a>
<div class="kw-controls">
  <button aria-label="Предыдущий кадр">←</button>
  <span>01</span><i></i><span></span>
  <button aria-label="Следующий кадр">→</button>
  <button class="kw-pause" aria-label="Приостановить показ"></button>
</div></div>`,
  );
  old.replaceWith(hero);
  function swipe(box, move) {
    let x, y;
    box.addEventListener(
      'touchstart',
      (e) => {
        x = e.touches[0].clientX;
        y = e.touches[0].clientY;
      },
      { passive: true },
    );
    box.addEventListener(
      'touchend',
      (e) => {
        let dx = e.changedTouches[0].clientX - x;
        if (
          Math.abs(dx) > 50 &&
          Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - y)
        )
          move(dx < 0 ? 1 : -1);
      },
      { passive: true },
    );
  }
  startCover(hero, swipe);
  createStories(swipe);
  const stage = $('.taste-stage'),
    button = $('#dish-explode');
  if (stage && button) {
    stage.tabIndex = 0;
    stage.setAttribute('role', 'button');
    stage.setAttribute('aria-label', 'Показать состав блюда');
    const details = el('div', 'kw-parts');
    stage.after(details);
    function toggle(on) {
      if ((button.getAttribute('aria-expanded') === 'true') !== on)
        button.click();
      stage.setAttribute('aria-pressed', on);
      details.innerHTML = Array.from(
        document.querySelectorAll('#dish-parts strong'),
        (n) => '<span>' + n.textContent + '</span>',
      ).join('');
      details.classList.toggle('kw-visible', on);
    }
    stage.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') toggle(true);
    };
    stage.onpointerleave = (e) => {
      if (e.pointerType === 'mouse') toggle(false);
    };
    stage.onclick = (e) =>
      toggle(
        e.pointerType === 'mouse' || !stage.classList.contains('expanded'),
      );
    stage.onkeydown = (e) => {
      if (['Enter', ' '].includes(e.key)) {
        e.preventDefault();
        stage.click();
      }
    };
    new MutationObserver(() => {
      if (!stage.classList.contains('expanded')) {
        details.classList.remove('kw-visible');
        stage.setAttribute('aria-pressed', 'false');
      }
    }).observe(stage, { attributes: true, attributeFilter: ['class'] });
  }
  const drinks = [
    [6, 'Малиновый чизкейк', 520, 4, 5, 6],
    [4, 'Кокос, матча и чиа', 580, 9, 8, 10],
    [0, 'Бабл-ти «Арахис»', 550, 16, 17],
    [9, 'Чёрный лес', 540, 18, 19],
    [11, 'Северный пломбир', 590, 20, 21],
    [3, 'Тропический чизкейк', 560, 7, 5],
    [5, 'Матча-тирамису', 620, 8, 24],
    [7, 'Раф-маршмеллоу', 490, 12, 13],
    [8, 'Пряный медовик', 530, 22, 23],
    [1, 'Несквик-брауни', 550, 26, 15],
    [2, 'Фраппе «Несквик»', 550, 19, 24],
  ];
  const names =
    'Говядина|Тимьян|Перец|Соль|Малина|Чизкейк|Крошка|Манго|Матча|Кокос|Чиа|Мята|Кофе|Маршмеллоу|Молоко|Брауни|Арахис|Тапиока|Вишня|Шоколад|Пломбир|Карамель|Мёд|Корица|Сливки|Лёд|Какао|Ваниль'.split(
      '|',
    );
  const bar = el(
    'div',
    'kw-bar',
    `<div class="kw-flavour"><button class="kw-cup" aria-label="Раскрыть вкусы напитка" aria-pressed="false"><img alt=""><span></span></button><div class="kw-info"><small>Ноты вкуса</small><h3></h3><p></p><div><button aria-label="Предыдущий напиток">←</button> <button aria-label="Следующий напиток">→</button></div></div></div><div class="kw-strip">${drinks.map(([f, n]) => `<button aria-label="${n}"><img loading="lazy" src="${file('d' + f)}" alt=""></button>`).join('')}</div>`,
  );
  $('.drink-grid').replaceWith(bar);
  const cup = $('.kw-cup'),
    items = bar.querySelectorAll('.kw-strip button');
  let drink = 0;
  function select(i) {
    drink = (i + drinks.length) % drinks.length;
    let [src, name, price, ...notes] = drinks[drink];
    $('.kw-cup img').src = file('d' + src);
    $('.kw-cup img').alt = name;
    $('.kw-info h3').textContent = name;
    $('.kw-info p').textContent = price + ' ₽';
    $('.kw-cup span').innerHTML = notes
      .map(
        (k, j) =>
          `<b style="--j:${j};--photo:url('${file(k < 16 ? 'k-ingredients' : '-more')}');--xy:${((k % 4) * 100) / 3}% ${(Math.floor((k % 16) / 4) * 100) / 3}%">${names[k]}</b>`,
      )
      .join('');
    items.forEach((b, j) => {
      b.onclick = () => select(j);
      b.setAttribute('aria-pressed', j === drink);
    });
    $('.kw-strip').scrollTo({
      left: items[drink].offsetLeft - $('.kw-strip').clientWidth / 2 + 40,
      behavior: light() ? 'instant' : 'smooth',
    });
    cup.setAttribute('aria-pressed', 'false');
  }
  select(0);
  cup.onclick = () =>
    cup.setAttribute(
      'aria-pressed',
      cup.getAttribute('aria-pressed') !== 'true',
    );
  bar
    .querySelectorAll('.kw-info button')
    .forEach((b, j) => (b.onclick = () => select(drink + (j ? 1 : -1))));
  swipe(cup, (d) => select(drink + d));
  const canvas = el('canvas', 'kw-air');
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d'),
    rand = Math.random;
  let w,
    h,
    x = 0,
    y = 0,
    px = 0,
    py = 0,
    last = 0,
    roots = [],
    waves = [],
    ripples = [],
    drift = [],
    snow = [];
  function resize() {
    w = canvas.width = innerWidth;
    h = canvas.height = innerHeight;
    snow = Array.from({ length: Math.min(96, w / 12) }, () => [
      rand() * w,
      rand() * h,
      rand() * 2 + 0.7,
      rand() * 6,
    ]);
  }
  resize();
  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => {
    if (light() || e.pointerType !== 'mouse') return;
    x = e.clientX;
    y = e.clientY;
    if (Math.hypot(x - px, y - py) > 10) {
      if (px && Math.hypot(x - px, y - py) < 160) {
        ripples.push([x, y, 8, 0.62]);
        if (ripples.length > 28) ripples.shift();
      }
      px = x;
      py = y;
    }
  });
  addEventListener('pointerdown', (e) => {
    if (!light()) waves.push([e.clientX, e.clientY, 0]);
  });
  function draw(t) {
    requestAnimationFrame(draw);
    if (t - last < 24) return;
    last = t;
    ctx.clearRect(0, 0, w, h);
    if (light()) return;
    ctx.fillStyle = '#fff';
    for (const f of snow) {
      f[1] = (f[1] + f[2] * 0.42) % (h + 10);
      f[0] = (f[0] + w + 0.4 * Math.sin(t * 0.00065 + f[3])) % w;
      ctx.globalAlpha = f[2] * 0.26;
      ctx.beginPath();
      ctx.arc(f[0], f[1], f[2], 0, 7);
      ctx.fill();
      if (f[2] > 2.45) {
        ctx.font = '14px serif';
        ctx.fillText('❄', f[0] - 6, f[1] + 5);
      }
    }
    ctx.lineWidth = 1.15;
    for (let i = 0; i < 5; i++) {
      const base = h * (0.16 + i * 0.17);
      ctx.beginPath();
      for (let px0 = 0; px0 <= w; px0 += 10) {
        const yy =
          base +
          Math.sin(px0 * 0.01 + t * 0.00022 + i * 1.3) * 7 +
          Math.sin(px0 * 0.0045 - t * 0.00014 + i) * 4;
        if (px0) ctx.lineTo(px0, yy);
        else ctx.moveTo(px0, yy);
      }
      ctx.strokeStyle = i % 2 ? '#d7eef6' : '#f4fbff';
      ctx.globalAlpha = 0.16 + (i % 3) * 0.04;
      ctx.stroke();
    }
    if (drift.length < 9 && rand() < 0.05) {
      drift.push([rand() * w, rand() * h, 12 + rand() * 10, 0.38]);
    }
    drift = drift.filter((r) => {
      r[2] += 0.2;
      r[3] -= 0.0018;
      ctx.globalAlpha = Math.max(0, r[3]);
      ctx.strokeStyle = '#e8f7ff';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.ellipse(r[0], r[1], r[2], r[2] * 0.58, 0, 0, 7);
      ctx.stroke();
      ctx.globalAlpha = Math.max(0, r[3] * 0.4);
      ctx.beginPath();
      ctx.ellipse(r[0], r[1], r[2] * 0.55, r[2] * 0.32, 0, 0, 7);
      ctx.stroke();
      return r[3] > 0 && r[2] < Math.max(w, h) * 0.22;
    });
    if (x) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 52);
      glow.addColorStop(0, 'rgba(232, 246, 255, 0.38)');
      glow.addColorStop(1, 'rgba(232, 246, 255, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 52, 0, 7);
      ctx.fill();
    }
    ripples = ripples.filter((r) => {
      r[2] += 0.32;
      r[3] -= 0.006;
      ctx.globalAlpha = Math.max(0, r[3]);
      ctx.strokeStyle = '#e7f6ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(r[0], r[1], r[2], r[2] * 0.62, 0, 0, 7);
      ctx.stroke();
      ctx.globalAlpha = Math.max(0, r[3] * 0.45);
      ctx.beginPath();
      ctx.ellipse(r[0], r[1], r[2] * 0.62, r[2] * 0.38, 0, 0, 7);
      ctx.stroke();
      return r[3] > 0;
    });
    waves = waves.filter((r) => {
      let [a, b, o] = r;
      ctx.strokeStyle = '#e7f6ff';
      ctx.globalAlpha = (1 - o) * 0.55;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(a, b, 10 + o * (38 + i * 22), 6 + o * (22 + i * 14), 0, 0, 7);
        ctx.stroke();
      }
      return (r[2] += 0.012) < 1;
    });
  }
  requestAnimationFrame(draw);
}
