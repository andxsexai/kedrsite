import { asset } from './asset.js';
import { isAccel } from './accel.js';
import { reduced } from './albums.js';

const slides = [
  {
    type: 'image',
    src: asset('/forest/k6.webp'),
    alt: 'Основной зал зимой',
    tone: '#c4a06a',
  },
  {
    type: 'image',
    src: asset('/events/banquet.webp'),
    alt: 'Банкетный зал Кедра с праздничной сервировкой',
    tone: '#d4b48a',
    kicker: 'Банкеты и мероприятия',
    script: 'Праздник в Кедре',
    float: {
      src: asset('/photos/long-table.jpg'),
      alt: 'Длинный банкетный стол с цветами и сервировкой',
    },
  },
  {
    type: 'image',
    src: asset('/forest/kvip.webp'),
    alt: 'Стол у пруда',
    tone: '#d2c09a',
  },
  {
    type: 'image',
    src: asset('/forest/k5.webp'),
    alt: 'Праздничный ужин',
    tone: '#b78462',
  },
  {
    type: 'image',
    src: asset('/forest/k3.webp'),
    alt: 'Вечер в сосновом бору',
    tone: '#6f8b78',
  },
];

const still = () => reduced.matches || isAccel();
const phone = () => matchMedia('(max-width: 760px)').matches;
const pad = (n) => String(n).padStart(2, '0');

function mediaFor(slide) {
  if (slide.type !== 'video') return { src: slide.src, poster: '' };
  const tall = phone();
  return {
    src: still() ? (tall ? slide.posterPortrait : slide.poster) : tall ? slide.portrait : slide.src,
    poster: tall ? slide.posterPortrait : slide.poster,
  };
}

export function startCover(hero, swipe) {
  const shot = hero.querySelector('.kw-shot');
  const count = hero.querySelector('.kw-controls span:last-of-type');
  const current = hero.querySelector('.kw-controls span');
  const bar = hero.querySelector('.kw-controls i');
  const [prev, next] = hero.querySelectorAll('.kw-controls button');
  const pause = hero.querySelector('.kw-pause');
  const veil = document.createElement('div');
  veil.className = 'kw-veil';
  veil.setAttribute('aria-hidden', 'true');
  shot.append(veil);
  const floater = document.createElement('figure');
  floater.className = 'kw-float';
  floater.innerHTML = '<img alt=""><figcaption>Банкеты и мероприятия</figcaption>';
  hero.append(floater);
  const kicker = hero.querySelector('.kw-kicker');
  const script = hero.querySelector('.kw-script');

  const layers = slides.map((slide, index) => {
    const layer = document.createElement('div');
    layer.className = 'kw-layer' + (index ? '' : ' kw-on');
    layer.dataset.tone = slide.tone;
    if (slide.type === 'video' && !still()) {
      const video = document.createElement('video');
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.loop = true;
      video.preload = index === 1 ? 'auto' : 'metadata';
      video.setAttribute('playsinline', '');
      video.setAttribute('muted', '');
      video.setAttribute('aria-label', slide.alt);
      const media = mediaFor(slide);
      video.poster = media.poster;
      video.src = media.src;
      layer.append(video);
    } else {
      const img = document.createElement('img');
      const media = mediaFor(slide);
      img.src = media.src;
      img.alt = slide.alt;
      img.fetchPriority = index ? 'low' : 'high';
      layer.append(img);
    }
    shot.append(layer);
    return layer;
  });

  if (count) count.textContent = pad(slides.length);
  hero.style.setProperty('--kw-tone', slides[0].tone);
  veil.style.background = slides[0].tone;

  let index = 0;
  let timer = 0;
  let paused = still();
  let washing = 0;
  let frame = 0;
  let px = 0;
  let py = 0;
  let tx = 0;
  let ty = 0;
  let sx = 0;
  let sy = 0;

  const videoOf = (layer) => layer.querySelector('video');

  function syncVideos() {
    layers.forEach((layer, i) => {
      const video = videoOf(layer);
      if (!video) return;
      const media = mediaFor(slides[i]);
      if (video.getAttribute('src') !== media.src) {
        video.poster = media.poster;
        video.src = media.src;
      }
      if (i === index && !paused && !document.hidden && scrollY < innerHeight) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }

  function hold() {
    const slide = slides[index];
    if (slide.type === 'video' && !still()) return 10500;
    return 6700;
  }

  function schedule() {
    clearTimeout(timer);
    if (paused || still()) return;
    timer = setTimeout(() => {
      if (!document.hidden && scrollY < innerHeight) go(1);
      else schedule();
    }, hold());
  }

  function paint() {
    current.textContent = pad(index + 1);
    bar.style.setProperty('--pos', index * 100 + '%');
    pause?.setAttribute('aria-pressed', String(paused));
    pause?.setAttribute('aria-label', paused ? 'Продолжить показ' : 'Приостановить показ');
    hero.style.setProperty('--kw-tone', slides[index].tone);
    veil.style.background = slides[index].tone;
    const slide = slides[index];
    kicker.textContent = slide.kicker || 'Зайцево\u2003 ✧\u2003 ресторан и отель';
    script.textContent = slide.script || 'В гостях у леса';
    hero.classList.toggle('kw-banquet', Boolean(slide.float));
    if (slide.float) {
      floater.querySelector('img').src = slide.float.src;
      floater.querySelector('img').alt = slide.float.alt;
    }
  }

  function go(step) {
    if (washing && !still()) return;
    const nextIndex = (index + step + slides.length) % slides.length;
    if (nextIndex === index) return;
    const from = layers[index];
    const to = layers[nextIndex];
    index = nextIndex;
    paint();
    if (still()) {
      layers.forEach((layer, i) => layer.classList.toggle('kw-on', i === index));
      syncVideos();
      return;
    }
    const token = ++washing;
    to.classList.add('kw-in', 'kw-on');
    from.classList.add('kw-out');
    const done = () => {
      if (token !== washing) return;
      washing = 0;
      from.classList.remove('kw-on', 'kw-out');
      to.classList.remove('kw-in');
      syncVideos();
      schedule();
    };
    to.addEventListener('animationend', done, { once: true });
    setTimeout(done, 1900);
    syncVideos();
  }

  function tick() {
    frame = 0;
    if (still()) {
      shot.style.transform = 'none';
      return;
    }
    px += (tx - px) * 0.08;
    py += (ty - py) * 0.08;
    sx += (scrollY * 0.22 - sx) * 0.12;
    shot.style.transform = `translate3d(${px.toFixed(2)}px, ${(py + sx).toFixed(2)}px, 0)`;
    if (Math.abs(tx - px) > 0.05 || Math.abs(ty - py) > 0.05 || Math.abs(scrollY * 0.22 - sx) > 0.05) {
      frame = requestAnimationFrame(tick);
    }
  }

  function request() {
    if (frame || still()) return;
    frame = requestAnimationFrame(tick);
  }

  prev.onclick = () => go(-1);
  next.onclick = () => go(1);
  pause && (pause.onclick = () => {
    paused = !paused;
    paint();
    syncVideos();
    schedule();
  });
  swipe(hero, go);
  hero.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') go(1);
    if (event.key === 'ArrowLeft') go(-1);
  });
  hero.tabIndex = 0;

  hero.addEventListener('pointermove', (event) => {
    if (still() || event.pointerType !== 'mouse') return;
    tx = (event.clientX / innerWidth - 0.5) * -28;
    ty = (event.clientY / innerHeight - 0.5) * -16;
    request();
  });
  hero.addEventListener('pointerleave', () => {
    tx = 0;
    ty = 0;
    request();
  });
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', () => {
    syncVideos();
    request();
  });
  document.addEventListener('visibilitychange', () => {
    syncVideos();
    schedule();
  });
  reduced.addEventListener('change', () => {
    paused = still() || paused;
    paint();
    syncVideos();
    schedule();
    request();
  });

  paint();
  syncVideos();
  schedule();
  request();
}
