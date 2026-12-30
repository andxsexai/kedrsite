import { loadLeads, updateLead, visitCount } from './store.js';
import { createPrivacy, acceptsStats } from './privacy.js';

function escaped(value) {
  const span = document.createElement('span');
  span.textContent = String(value ?? '');
  return span.innerHTML;
}

let filter = 'all';

function render() {
  const leads = loadLeads();
  const visible = leads.filter((lead) => filter === 'all' || lead.type === filter);
  const bookings = leads.filter((lead) => lead.type === 'бронь').length;
  const deliveries = leads.filter((lead) => lead.type === 'доставка').length;
  const fresh = leads.filter((lead) => lead.status === 'новая').length;

  document.getElementById('stats').innerHTML = `
    <article class="stat"><span>Визиты с устройства</span><strong>${acceptsStats() ? visitCount() : 'Выкл.'}</strong></article>
    <article class="stat"><span>Все заявки</span><strong>${leads.length}</strong></article>
    <article class="stat"><span>Бронь / доставка</span><strong>${bookings} / ${deliveries}</strong></article>
    <article class="stat"><span>Новые</span><strong>${fresh}</strong></article>
  `;

  document.getElementById('list').innerHTML = visible.length
    ? visible.map((lead) => `
      <article class="lead">
        <header>
          <strong>${escaped(lead.type)}</strong>
          <span class="muted">${new Date(lead.createdAt).toLocaleString('ru-RU')}</span>
        </header>
        <div>${escaped(lead.name)} · ${escaped(lead.phone)}</div>
        <div class="muted">${escaped(lead.date)} ${escaped(lead.time)} ${lead.guests ? `· ${escaped(lead.guests)} гостей` : ''}</div>
        <div>${escaped(lead.items || lead.comment || lead.address)}</div>
        <label>Статус
          <select>
            ${['новая', 'в работе', 'подтверждена', 'закрыта'].map((status) => `<option ${lead.status === status ? 'selected' : ''}>${status}</option>`).join('')}
          </select>
        </label>
      </article>
    `).join('')
    : '<p class="muted">Заявок пока нет. Они появятся после формы брони или доставки на сайте.</p>';

  document.querySelectorAll('#list select').forEach((select, i) => {
    select.addEventListener('change', () => {
      updateLead(visible[i].id, { status: select.value });
      render();
    });
  });
}

document.querySelectorAll('.toolbar button').forEach((button) => {
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    document.querySelectorAll('.toolbar button').forEach((el) => el.classList.toggle('active', el === button));
    render();
  });
});

createPrivacy(render);
render();
