const KEY = 'kedr-site-leads';
const VISIT_KEY = 'kedr-site-visits';

export function loadLeads() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveLead(lead) {
  const leads = loadLeads();
  const item = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    status: 'новая',
    ...lead,
  };
  leads.unshift(item);
  localStorage.setItem(KEY, JSON.stringify(leads));
  return item;
}

export function updateLead(id, patch) {
  const leads = loadLeads().map((lead) => (lead.id === id ? { ...lead, ...patch } : lead));
  localStorage.setItem(KEY, JSON.stringify(leads));
  return leads;
}

export function trackVisit() {
  const visits = Number(localStorage.getItem(VISIT_KEY) || '0') + 1;
  localStorage.setItem(VISIT_KEY, String(visits));
  return visits;
}

export function visitCount() {
  return Number(localStorage.getItem(VISIT_KEY) || '0');
}
