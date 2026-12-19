/**
 * Shared UI helpers: safe HTML escaping, badges, modals, and Lucide icon refresh.
 */

export function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function priorityBadge(level) {
  const cls =
    level === 'High'
      ? 'badge-high'
      : level === 'Medium'
      ? 'badge-medium'
      : 'badge-low';
  const icon = level === 'High' ? '▲' : level === 'Medium' ? '●' : '▽';
  return `<span class="badge ${cls}">${icon} ${esc(level)}</span>`;
}

export function statusBadge(status) {
  const map = {
    Overdue: 'badge-overdue',
    'Due today': 'badge-due-today',
    Paid: 'badge-paid',
    'Partially paid': 'badge-partial',
    'Not due': 'badge-not-due',
    Active: 'badge-active',
    Inactive: 'badge-inactive',
    Archived: 'badge-archived',
  };
  const cls = map[status] || 'badge-neutral';
  return `<span class="badge ${cls}">${esc(status)}</span>`;
}

export function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

export function openModal({ title, bodyHtml, footerHtml = '', large = false, onMount }) {
  const root = document.getElementById('modal-root');
  const dialog = document.getElementById('modal-dialog');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const footerEl = document.getElementById('modal-footer');

  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHtml;
  dialog.classList.toggle('modal-lg', Boolean(large));

  if (footerHtml) {
    footerEl.innerHTML = footerHtml;
    footerEl.classList.remove('hidden');
  } else {
    footerEl.innerHTML = '';
    footerEl.classList.add('hidden');
  }

  root.classList.remove('hidden');
  refreshIcons();
  if (typeof onMount === 'function') onMount(bodyEl, footerEl);
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  root.classList.add('hidden');
  document.getElementById('modal-body').innerHTML = '';
  document.getElementById('modal-footer').innerHTML = '';
}
