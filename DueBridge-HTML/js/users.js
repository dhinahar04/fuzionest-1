/**
 * User & Employee Management module:
 * - Roles: Sales Head, Sales Rep, Accounts Team
 * - Add, Edit, Activate, Deactivate, Archive
 * - Duplicate ID and Email validation
 */
import { upsertEmployee } from './credit.js';
import { REGIONS } from './seed.js';
import { esc, statusBadge, openModal, closeModal } from './ui.js';

let roleFilter = 'All';

export function renderUsers(container, ctx) {
  const { state, role, updateState } = ctx;
  const canManage = role === 'Data Administrator';

  const list = (state.employees || []).filter(
    (e) => roleFilter === 'All' || e.role === roleFilter
  );

  container.innerHTML = `
    <div class="card">
      <div class="toolbar">
        <div class="toolbar-group">
          <select id="usr-role-filter" class="select" style="width:180px;">
            ${['All', 'Sales Head', 'Sales Rep', 'Accounts Team']
              .map((r) => `<option value="${r}" ${roleFilter === r ? 'selected' : ''}>${r === 'All' ? 'All Roles' : r}</option>`)
              .join('')}
          </select>
        </div>
        <div class="toolbar-group">
          ${canManage ? '<button id="usr-add" class="btn btn-primary" type="button">+ Add Employee</button>' : ''}
        </div>
      </div>
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Employee ID</th>
            <th>Name &amp; Contact</th>
            <th>Role</th>
            <th>Territory / Dept</th>
            <th>Joining Date</th>
            <th>Status</th>
            <th class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${
            list.length === 0
              ? '<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--text-secondary);">No employees found.</td></tr>'
              : list
                  .map(
                    (e) => `
            <tr>
              <td><strong>${esc(e.id)}</strong></td>
              <td>
                <div><strong>${esc(e.name)}</strong></div>
                <div style="font-size:11.5px;color:var(--text-secondary);">${esc(e.email)} · ${esc(e.phone)}</div>
              </td>
              <td>${esc(e.role)}</td>
              <td>${esc(e.territory || e.department || (e.regions ? e.regions.join(', ') : '—'))}</td>
              <td>${esc(e.joiningDate)}</td>
              <td>${statusBadge(e.status)}</td>
              <td class="text-right">
                ${
                  canManage
                    ? `<div style="display:inline-flex;gap:6px;">
                        <button class="btn btn-sm btn-secondary usr-edit-btn" data-id="${esc(e.id)}" type="button">Edit</button>
                        <button class="btn btn-sm btn-secondary usr-toggle-btn" data-id="${esc(e.id)}" type="button">${e.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                      </div>`
                    : '<span style="color:var(--text-muted);font-size:12px;">Read-only</span>'
                }
              </td>
            </tr>`
                  )
                  .join('')
          }
        </tbody>
      </table>
    </div>
  `;

  container.querySelector('#usr-role-filter')?.addEventListener('change', (e) => {
    roleFilter = e.target.value;
    renderUsers(container, ctx);
  });
  container.querySelector('#usr-add')?.addEventListener('click', () => openEmployeeForm(null, state, updateState));
  container.querySelectorAll('.usr-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const emp = state.employees.find((x) => x.id === btn.dataset.id);
      if (emp) openEmployeeForm(emp, state, updateState);
    });
  });
  container.querySelectorAll('.usr-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const employees = state.employees.map((x) =>
        x.id === btn.dataset.id
          ? { ...x, status: x.status === 'Active' ? 'Inactive' : 'Active' }
          : x
      );
      updateState({ ...state, employees }, 'Toggled employee status', btn.dataset.id);
    });
  });
}

function openEmployeeForm(emp, state, updateState) {
  const isEdit = Boolean(emp);
  const e = emp || {
    id: `EMP-${String((state.employees?.length || 0) + 1).padStart(3, '0')}`,
    name: '',
    email: '',
    phone: '',
    role: 'Sales Rep',
    status: 'Active',
    joiningDate: '2026-12-15',
    territory: REGIONS[0],
    department: '',
  };

  openModal({
    title: isEdit ? `Edit Employee: ${e.name}` : 'Add New Employee',
    bodyHtml: `
      <div id="usr-err" class="alert alert-error hidden"></div>
      <div class="form-grid-2">
        <label class="field">Employee ID *
          <input id="f-usr-id" class="input" value="${esc(e.id)}" ${isEdit ? 'disabled' : ''} />
        </label>
        <label class="field">Full Name *
          <input id="f-usr-name" class="input" value="${esc(e.name)}" />
        </label>
        <label class="field">Email *
          <input id="f-usr-email" class="input" type="email" value="${esc(e.email)}" />
        </label>
        <label class="field">Phone *
          <input id="f-usr-phone" class="input" value="${esc(e.phone)}" />
        </label>
        <label class="field">Role *
          <select id="f-usr-role" class="select">
            <option value="Sales Head" ${e.role === 'Sales Head' ? 'selected' : ''}>Sales Head</option>
            <option value="Sales Rep" ${e.role === 'Sales Rep' ? 'selected' : ''}>Sales Rep</option>
            <option value="Accounts Team" ${e.role === 'Accounts Team' ? 'selected' : ''}>Accounts Team</option>
          </select>
        </label>
        <label class="field">Joining Date
          <input id="f-usr-join" class="input" type="date" value="${esc(e.joiningDate)}" />
        </label>
        <label class="field">Territory (Sales Rep)
          <select id="f-usr-terr" class="select">
            ${REGIONS.map((r) => `<option value="${esc(r)}" ${e.territory === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Department (Accounts)
          <input id="f-usr-dept" class="input" value="${esc(e.department || '')}" placeholder="e.g. Collections" />
        </label>
      </div>
    `,
    footerHtml: `
      <button id="usr-cancel" class="btn btn-secondary" type="button">Cancel</button>
      <button id="usr-save" class="btn btn-primary" type="button">${isEdit ? 'Save Changes' : 'Add Employee'}</button>
    `,
    onMount: (body, footer) => {
      footer.querySelector('#usr-cancel').addEventListener('click', closeModal);
      footer.querySelector('#usr-save').addEventListener('click', () => {
        const payload = {
          ...e,
          id: body.querySelector('#f-usr-id').value,
          name: body.querySelector('#f-usr-name').value,
          email: body.querySelector('#f-usr-email').value,
          phone: body.querySelector('#f-usr-phone').value,
          role: body.querySelector('#f-usr-role').value,
          joiningDate: body.querySelector('#f-usr-join').value,
          territory: body.querySelector('#f-usr-terr').value,
          department: body.querySelector('#f-usr-dept').value.trim(),
        };
        const res = upsertEmployee(state.employees || [], payload, isEdit);
        if ('error' in res) {
          const err = body.querySelector('#usr-err');
          err.textContent = res.error;
          err.classList.remove('hidden');
          return;
        }
        closeModal();
        updateState(
          { ...state, employees: res.employees },
          isEdit ? 'Updated employee' : 'Added employee',
          payload.id
        );
      });
    },
  });
}
