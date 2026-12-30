import { loadLeads, updateLead, visitCount } from './store.js';

let filter = 'all';

function render() {
  const leads = loadLeads();
  const visible = leads.filter((lead) => filter === 'all' || lead.type === filter);
  const bookings = leads.filter((lead) => lead.type === 'бронь').length;
  const deliveries = leads.filter((lead) => lead.type === 'доставка').length;
  const fresh = leads.filter((lead) => lead.status === 'новая').length;

  document.getElementById('stats').innerHTML = `
    <article class="stat"><span>Визиты</span><strong>${visitCount()}</strong></article>
    <article class="stat"><span>Все заявки</span><strong>${leads.length}</strong></article>
    <article class="stat"><span>Бронь / доставка</span><strong>${bookings} / ${deliveries}</strong></article>
    <article class="stat"><span>Новые</span><strong>${fresh}</strong></article>
  `;

  document.getElementById('list').innerHTML = visible.length
    ? visible.map((lead) => `
      <article class="lead">
        <header>
          <strong>${lead.type}</strong>
          <span class="muted">${new Date(lead.createdAt).toLocaleString('ru-RU')}</span>
        </header>
        <div>${lead.name || ''} · ${lead.phone || ''}</div>
        <div class="muted">${lead.date || ''} ${lead.time || ''} ${lead.guests ? `· ${lead.guests} гостей` : ''}</div>
        <div>${lead.items || lead.comment || lead.address || ''}</div>
        <label>Статус
          <select data-id="${lead.id}">
            ${['новая', 'в работе', 'подтверждена', 'закрыта'].map((status) => `<option ${lead.status === status ? 'selected' : ''}>${status}</option>`).join('')}
          </select>
        </label>
      </article>
    `).join('')
    : '<p class="muted">Заявок пока нет. Они появятся после формы брони или доставки на сайте.</p>';

  document.querySelectorAll('select[data-id]').forEach((select) => {
    select.addEventListener('change', () => {
      updateLead(select.dataset.id, { status: select.value });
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

render();
