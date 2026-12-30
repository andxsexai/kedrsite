import { asset } from './asset.js';
import { formatPrice } from './data.js';
import { reduced } from './albums.js';
import { isAccel } from './accel.js';
import './drinks.css';

// Paths follow the original 768 × 1376 photographs. The rim and the
// ingredient boundary are shared by adjacent layers in the assembled cup.
const drinks = [
  {
    id: 'raspberry', name: 'Малиновый чизкейк', price: 520, recipe: 'Сливочный сыр, малина, печенье, сливки',
    focal: 70, offset: -50, rim: 665,
    crown: 'M184 579 Q185 553 209 536 Q215 477 272 481 Q288 419 341 434 L374 405 L410 391 L445 407 L478 408 L505 438 L545 450 Q586 403 637 427 Q707 445 696 531 L685 563 L696 585',
    lip: 'Q692 689 427 694 Q197 682 184 579',
    filling: 'L665 700 Q550 813 426 767 Q265 763 213 688 Z',
    cup: 'M213 687 Q265 762 426 766 Q550 812 665 699 L595 1148 Q574 1202 439 1204 Q293 1201 274 1155 Z',
  },
  {
    id: 'matcha', name: 'Кокос, матча и чиа', price: 580, recipe: 'Матча, кокосовое молоко, чиа, белый шоколад',
    focal: 58, rim: 520,
    crown: 'M121 440 Q127 348 325 337 L324 324 Q375 316 405 384 Q427 315 507 276 Q494 316 474 340 Q647 359 654 434',
    lip: 'Q660 550 388 557 Q123 546 121 440',
    filling: 'L613 600 Q490 696 164 600 Z',
    cup: 'M164 599 Q490 695 613 599 L549 1041 Q540 1097 388 1102 Q241 1101 218 1046 Z',
  },
  {
    id: 'peanut', name: 'Бабл-ти «Арахис»', price: 550, recipe: 'Арахисовая паста, молоко, тапиока, карамель',
    focal: 64, rim: 568,
    crown: 'M114 501 Q118 442 218 419 L226 392 L275 378 L290 354 L337 347 L353 316 L396 330 L450 323 L467 342 L500 354 L529 405 L571 446 Q654 461 658 505',
    lip: 'Q648 602 397 608 Q132 608 114 501',
    filling: 'L618 635 Q403 780 151 627 Z',
    cup: 'M151 626 Q403 779 618 634 L555 1124 Q533 1181 384 1188 Q235 1185 211 1120 Z',
  },
  {
    id: 'chocolate', name: 'Чёрный лес', price: 540, recipe: 'Тёмный шоколад, вишня, розмарин, сливки',
    focal: 70, rim: 622,
    crown: 'M159 597 Q163 567 245 556 L146 489 L241 516 L157 463 L254 506 L178 442 L252 494 L194 423 L289 524 L276 472 L316 514 L341 497 L378 485 L424 499 L467 519 L479 552 Q617 554 616 595',
    lip: 'Q605 647 392 649 Q163 640 159 597',
    filling: 'L579 709 Q379 770 201 709 Z',
    cup: 'M201 708 Q379 769 579 708 L524 1106 Q502 1144 391 1144 Q256 1141 248 1108 Z',
  },
  {
    id: 'cedar', name: 'Северный пломбир', price: 590, recipe: 'Солёная карамель, кедровый крем, сливки, соль',
    focal: 70, rim: 633,
    crown: 'M121 556 Q116 449 389 449 Q642 459 650 558',
    lip: 'Q647 663 391 672 Q128 660 121 556',
    filling: 'L604 707 Q385 822 173 711 Z',
    cup: 'M173 710 Q385 821 604 706 L542 1074 Q509 1122 390 1126 Q251 1124 233 1081 Z',
  },
];

export function createDrinks() {
  const grid = document.querySelector('.drink-grid');
  const dialog = document.getElementById('drink-viewer');
  const glass = dialog.querySelector('.glass');
  const stack = glass.querySelector('.glass-stack');
  const toggle = dialog.querySelector('.drink-copy button');
  let current = 0;
  let pinned = false;

  function separate(open) {
    glass.classList.toggle('separated', open);
    glass.setAttribute('aria-pressed', String(open));
    toggle.setAttribute('aria-pressed', String(open));
    toggle.textContent = open ? 'Собрать обратно' : 'Разобрать по слоям';
  }

  function show(index) {
    current = (index + drinks.length) % drinks.length;
    const d = drinks[current];
    const url = asset('/drinks/' + d.id + '.webp');
    pinned = false;
    separate(false);
    dialog.querySelector('.eyebrow').textContent = 'Бар Кедра';
    dialog.querySelector('h2').textContent = d.name;
    dialog.querySelector('.drink-recipe').textContent = d.recipe;
    dialog.querySelector('.drink-price').textContent = formatPrice(d.price);
    stack.style.setProperty('--shift', (d.offset || 0) / 768 * 100 + '%');
    const layer = (name, path) => `
      <svg class="${name}" viewBox="0 0 768 1376" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="${name}-clip"><path clip-rule="evenodd" d="${path}"/></clipPath></defs>
        <image width="768" height="1376" href="${url}" clip-path="url(#${name}-clip)"/>
      </svg>`;
    // Reverse the rim by tracing the layer below it with an even-odd cutout.
    const band = d.crown + ' ' + d.filling + ' ' + d.crown + ' ' + d.lip + ' Z';
    stack.innerHTML = layer('tumbler', d.cup) + layer('ingredients', band) +
      `<span class="ice" style="top:${d.rim / 1376 * 100}%"><i></i><i></i><i></i></span>` +
      layer('topping', d.crown + ' ' + d.lip + ' Z');
  }

  drinks.forEach((drink, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.setAttribute('aria-haspopup', 'dialog');
    card.innerHTML = `
      <span class="drink-photo"><img loading="lazy" src="${asset('/drinks/' + drink.id + '.webp')}"
        style="object-position:50% ${drink.focal}%" alt="" /></span>
      <span class="drink-label">${drink.name}</span>
      <span class="drink-cost">${formatPrice(drink.price)} <svg class="icon" aria-hidden="true"><use href="#arrow"/></svg></span>`;
    grid.append(card);
    card.addEventListener('click', () => { show(i); dialog.showModal(); });
  });
  for (const control of [toggle, glass]) control.addEventListener('click', () => {
    pinned = !pinned;
    separate(pinned);
  });
  glass.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !reduced.matches && !isAccel()) separate(true);
  });
  glass.addEventListener('pointerleave', () => separate(pinned));
  dialog.querySelector('.drink-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.prev').addEventListener('click', () => show(current - 1));
  dialog.querySelector('.next').addEventListener('click', () => show(current + 1));
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });
}
