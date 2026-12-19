/**
 * Main Application Entry Point & State Controller for DueBridge-HTML.
 */
import { REPORT_DATE, scope } from './credit.js';
import { REGIONS, REPS } from './seed.js';
import { loadAppState, saveAppState, appendActivity } from './storage.js';
import { refreshIcons, closeModal } from './ui.js';
import { renderDashboard } from './dashboard.js';
import { renderDealers } from './dealers.js';
import { renderInvoices } from './invoices.js';
import { renderFollowups, openFollowupModal } from './followups.js';
import { renderPayments } from './payments.js';
import { renderUsers } from './users.js';
import { renderImportExport } from './importExport.js';
import { renderDataManagement } from './dataManagement.js';
import { renderSetup } from './setup.js';
import { renderHelp } from './help.js';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: 'layout-dashboard' },
  { id: 'dealers', label: 'Dealers', icon: 'users' },
  { id: 'invoices', label: 'Invoices', icon: 'file-text' },
  { id: 'followups', label: 'Follow-ups', icon: 'phone-call' },
  { id: 'payments', label: 'Payments', icon: 'indian-rupee' },
  { id: 'users', label: 'Users', icon: 'user-cog' },
  { id: 'import', label: 'Import Data', icon: 'upload' },
  { id: 'data', label: 'Data Management', icon: 'database' },
  { id: 'setup', label: 'Setup', icon: 'settings' },
  { id: 'help', label: 'Help', icon: 'help-circle' },
];

let state = loadAppState();
let currentPage = 'overview';
let regionFilter = 'All';
let currentRole = 'Data Administrator';
let currentRep = REPS[0];

function init() {
  // Populate region filter
  const regEl = document.getElementById('region-filter');
  REGIONS.forEach((r) => {
    const opt = document.createElement('option');
    opt.value = r;
    opt.textContent = r;
    regEl.appendChild(opt);
  });

  // Populate rep switcher
  const repEl = document.getElementById('rep-switcher');
  REPS.forEach((r) => {
    const opt = document.createElement('option');
    opt.value = r;
    opt.textContent = `Rep: ${r}`;
    repEl.appendChild(opt);
  });

  // Event listeners
  regEl.addEventListener('change', (e) => {
    regionFilter = e.target.value;
    render();
  });

  document.getElementById('role-switcher').addEventListener('change', (e) => {
    currentRole = e.target.value;
    repEl.classList.toggle('hidden', currentRole !== 'Sales Rep');
    render();
  });

  repEl.addEventListener('change', (e) => {
    currentRep = e.target.value;
    render();
  });

  document.getElementById('collapse-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('collapsed');
  });

  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('mobile-open');
  });

  document.getElementById('go-data-mgmt').addEventListener('click', () => {
    currentPage = 'data';
    render();
  });

  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-root').addEventListener('click', (e) => {
    if (e.target.id === 'modal-root') closeModal();
  });

  render();
}

function updateState(nextState, action, target) {
  const activities = action
    ? appendActivity(nextState, currentRole, currentRole, action, target || '')
    : nextState.activities;
  state = { ...nextState, activities };
  saveAppState(state);
  render();
}

function navigate(pageId) {
  currentPage = pageId;
  document.getElementById('sidebar').classList.remove('mobile-open');
  render();
}

function renderNav() {
  const nav = document.getElementById('sidebar-nav');
  nav.innerHTML = NAV_ITEMS.map(
    (item) => `
    <button class="nav-item ${currentPage === item.id ? 'active' : ''}" data-page="${item.id}" type="button">
      <i data-lucide="${item.icon}"></i>
      <span class="nav-label">${item.label}</span>
    </button>`
  ).join('');

  nav.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.page));
  });
}

function render() {
  renderNav();

  const today = state.company?.reportingDate || REPORT_DATE;
  const activeRep = currentRole === 'Sales Rep' ? currentRep : null;
  const scoped = scope(state, regionFilter, activeRep);

  const navItem = NAV_ITEMS.find((n) => n.id === currentPage);
  document.getElementById('page-title').textContent = navItem ? navItem.label : 'Overview';
  document.getElementById('page-subtitle').textContent = `As of ${today}${
    regionFilter !== 'All' ? ` · ${regionFilter}` : ''
  }${activeRep ? ` · ${activeRep}` : ''}`;

  const demoBanner = document.getElementById('demo-banner');
  demoBanner.classList.toggle('hidden', !state.isDemo);
  document.getElementById('demo-date').textContent = today;

  const container = document.getElementById('app-content');
  const ctx = {
    state,
    scoped,
    today,
    role: currentRole,
    updateState,
    onNavigate: navigate,
    onLogFollowup: (dealerId) => openFollowupModal(dealerId, state, today, updateState),
  };

  switch (currentPage) {
    case 'overview':
      renderDashboard(container, ctx);
      break;
    case 'dealers':
      renderDealers(container, ctx);
      break;
    case 'invoices':
      renderInvoices(container, ctx);
      break;
    case 'followups':
      renderFollowups(container, ctx);
      break;
    case 'payments':
      renderPayments(container, ctx);
      break;
    case 'users':
      renderUsers(container, ctx);
      break;
    case 'import':
      renderImportExport(container, ctx);
      break;
    case 'data':
      renderDataManagement(container, ctx);
      break;
    case 'setup':
      renderSetup(container, ctx);
      break;
    case 'help':
      renderHelp(container, ctx);
      break;
    default:
      renderDashboard(container, ctx);
  }

  refreshIcons();
}

document.addEventListener('DOMContentLoaded', init);
