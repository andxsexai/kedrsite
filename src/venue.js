export function createTabs() {
  const tabs = [...document.querySelectorAll('#place [role=tab]')];
  const panel = tab => document.getElementById(tab.getAttribute('aria-controls'));
  function select(active) {
    tabs.forEach(tab => {
      const selected = tab === active;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute('aria-selected', String(selected));
      panel(tab).hidden = !selected;
    });
  }
  function followHash() {
    const tab = tabs.find(item => '#' + panel(item).id === location.hash);
    if (!tab) return;
    select(tab);
    document.getElementById('place').scrollIntoView();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      select(tab);
      history.replaceState(null, '', '#' + panel(tab).id);
    });
    tab.addEventListener('keydown', event => {
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (next == null) return;
      event.preventDefault();
      const target = tabs[(next + tabs.length) % tabs.length];
      target.focus();
      target.click();
    });
  });
  window.addEventListener('hashchange', followHash);
  followHash();
}
