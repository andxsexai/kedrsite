import { clearVisits, trackVisit } from './store.js';
import './privacy.css';

const cookie = 'kedrmark_v1';
function choice() {
  try {
    return document.cookie.split('; ').find(item => item.startsWith(cookie + '='))?.split('=')[1];
  } catch { return undefined; }
}

export const acceptsStats = () => choice() === 'stats';

export function createPrivacy(refresh) {
  const panel = document.createElement('dialog');
  panel.className = 'privacy';
  panel.setAttribute('aria-labelledby', 'privacy-heading');
  panel.innerHTML = `
    <h2 id="privacy-heading">Cookie и данные</h2>
    <p>Ваш выбор сохраняется в cookie на 180 дней. Лёгкий режим и заявки сохраняются в браузере только по вашему действию.</p>
    <p>С вашего разрешения сайт считает открытия главной страницы на этом устройстве. Статистика хранится только здесь. Отказ удалит счётчик.</p>
    <p class="privacy-status" role="status"></p>
    <div><button value="required">Только необходимые</button><button value="stats">Разрешить статистику</button></div>
    <button class="dismiss">Закрыть</button>`;
  document.body.append(panel);
  const status = panel.querySelector('.privacy-status');
  const notice = document.createElement('aside');
  notice.className = 'privacy-note';
  notice.setAttribute('aria-label', 'Выбор cookie');
  notice.innerHTML = `
    <p>По умолчанию включены только необходимые cookie. <button class="details">Подробнее</button></p>
    <div><button value="required">Только необходимые</button><button value="stats">Разрешить статистику</button></div>`;
  const anchor = document.querySelector('.stage') || document.querySelector('header');
  if (!choice()) anchor.after(notice);

  const open = () => {
    status.textContent = acceptsStats() ? 'Статистика включена.' : 'Статистика выключена.';
    panel.showModal();
  };
  document.querySelector('.cookie-settings').addEventListener('click', open);
  notice.querySelector('.details').addEventListener('click', open);
  panel.querySelector('.dismiss').addEventListener('click', () => panel.close());

  let counted = false;
  function sync() {
    try {
      if (!acceptsStats()) {
        clearVisits();
        counted = false;
      } else if (!refresh && !counted) {
        trackVisit();
        counted = true;
      }
    } catch { /* The site also works when storage is disabled. */ }
    if (choice()) notice.remove();
    refresh?.();
  }
  function save(event) {
    const value = event.target.value;
    if (value !== 'required' && value !== 'stats') return;
    try {
      const secure = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = cookie + '=' + value + '; Path=' + import.meta.env.BASE_URL +
        '; Max-Age=15552000; SameSite=Lax' + secure;
    } catch { /* Check below for blocked cookies. */ }
    notice.remove();
    sync();
    if (choice() !== value) {
      if (!panel.open) panel.showModal();
      status.textContent = 'Браузер не сохранил выбор. Статистика без согласия не ведётся.';
    } else panel.close();
  }
  for (const host of [panel, notice]) host.addEventListener('click', save);
  window.addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  sync();
}
