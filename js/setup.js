/**
 * 10-Step Company Onboarding & Setup Wizard.
 */
import { REPORT_DATE } from './credit.js';
import { seedFullState } from './storage.js';
import { esc } from './ui.js';

export function renderSetup(container, ctx) {
  const { state, updateState, onNavigate } = ctx;
  const c = state.company || {};
  const step = c.setupStep || 1;

  const steps = [
    'Company Profile',
    'Reporting Date',
    'Sales Head Setup',
    'Sales Reps Setup',
    'Accounts Team Setup',
    'Dealer Onboarding',
    'Opening Invoices',
    'Payment History',
    'Follow-up Schedule',
    'Review & Complete',
  ];

  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Company Setup Wizard (Step ${step} of 10)</div>
          <div class="card-subtitle">${esc(steps[step - 1] || 'Setup')}</div>
        </div>
        <button id="set-load-demo" class="btn btn-secondary" type="button">Load Demo Dataset</button>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:18px;">
        ${steps
          .map(
            (s, i) => `
          <button class="tab-btn ${step === i + 1 ? 'active' : ''}" data-step="${i + 1}" type="button">
            ${i + 1}. ${esc(s)}
          </button>`
          )
          .join('')}
      </div>

      <div class="form-grid-2" style="margin-bottom:16px;">
        <label class="field">Company Name
          <input id="set-name" class="input" value="${esc(c.name || '')}" placeholder="e.g. Sri Murugan Distributors" />
        </label>
        <label class="field">GSTIN
          <input id="set-gstin" class="input" value="${esc(c.gstin || '')}" placeholder="33AABCC1234D1Z5" />
        </label>
        <label class="field">Address
          <input id="set-addr" class="input" value="${esc(c.address || '')}" placeholder="City, State" />
        </label>
        <label class="field">Reporting Date
          <input id="set-date" class="input" type="date" value="${esc(c.reportingDate || REPORT_DATE)}" />
        </label>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <button id="set-go-users" class="btn btn-secondary" type="button">Manage Employees (${(state.employees || []).length})</button>
          <button id="set-go-dealers" class="btn btn-secondary" type="button">Manage Dealers (${state.dealers.length})</button>
          <button id="set-go-import" class="btn btn-secondary" type="button">Import Excel/CSV</button>
        </div>
        <div class="toolbar-group">
          <button id="set-save" class="btn btn-primary" type="button">Save Profile &amp; Mark Complete</button>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('.tab-btn[data-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateState(
        {
          ...state,
          company: { ...c, setupStep: Number(btn.dataset.step) },
        },
        'Updated setup step',
        `Step ${btn.dataset.step}`
      );
    });
  });

  container.querySelector('#set-load-demo')?.addEventListener('click', () => {
    updateState(seedFullState(), 'Loaded demo dataset from Setup', '300 dealers');
  });
  container.querySelector('#set-go-users')?.addEventListener('click', () => onNavigate('users'));
  container.querySelector('#set-go-dealers')?.addEventListener('click', () => onNavigate('dealers'));
  container.querySelector('#set-go-import')?.addEventListener('click', () => onNavigate('import'));

  container.querySelector('#set-save')?.addEventListener('click', () => {
    updateState(
      {
        ...state,
        company: {
          ...c,
          name: container.querySelector('#set-name').value.trim(),
          gstin: container.querySelector('#set-gstin').value.trim(),
          address: container.querySelector('#set-addr').value.trim(),
          reportingDate: container.querySelector('#set-date').value || REPORT_DATE,
          setupCompleted: true,
          setupStep: 10,
        },
      },
      'Saved company profile',
      container.querySelector('#set-name').value.trim() || 'Company'
    );
  });
}
