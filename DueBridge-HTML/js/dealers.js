/**
 * Dealers Management module:
 * - Search by name/ID, filter by status
 * - Add, Edit, Archive, Safe Delete
 * - Dealer Detail modal (invoices, payments, follow-ups)
 * - Sorting, pagination, Excel export
 */
import {
  inr,
  summaries,
  invoiceRow,
  upsertDealer,
  deleteDealerSafely,
} from './credit.js';
import { REGIONS, REPS } from './seed.js';
import { esc, statusBadge, openModal, closeModal } from './ui.js';

let searchQ = '';
let statusFilter = 'Active';
let sortKey = 'out';
let sortDir = 'desc';
let page = 1;
const PAGE_SIZE = 25;

export function renderDealers(container, ctx) {
  const { scoped, state, today, role, updateState } = ctx;
  const canEdit = role === 'Data Administrator' || role === 'Sales Head';

  const allSummaries = summaries(scoped, today);
  const filtered = allSummaries.filter((x) => {
    const st = x.d.status || 'Active';
    if (statusFilter !== 'All' && st !== statusFilter) return false;
    if (searchQ) {
      const q = searchQ.toLowerCase();
      return (
        x.d.name.toLowerCase().includes(q) ||
        x.d.id.toLowerCase().includes(q) ||
        (x.d.region || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  filtered.sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    if (sortKey === 'name') return a.d.name.localeCompare(b.d.name) * dir;
    if (sortKey === 'id') return a.d.id.localeCompare(b.d.id) * dir;
    return ((a[sortKey] || 0) - (b[sortKey] || 0)) * dir;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (page > totalPages) page = totalPages;
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  container.innerHTML = `
    <div class="card">
      <div class="toolbar">
        <div class="toolbar-group">
          <input id="dlr-search" class="input" style="width:240px;" type="search" placeholder="Search dealer name or ID..." value="${esc(searchQ)}" />
          <select id="dlr-status" class="select" style="width:150px;">
            <option value="Active" ${statusFilter === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Archived" ${statusFilter === 'Archived' ? 'selected' : ''}>Archived</option>
            <option value="All" ${statusFilter === 'All' ? 'selected' : ''}>All Statuses</option>
          </select>
        </div>
        <div class="toolbar-group">
          <button id="dlr-export" class="btn btn-secondary" type="button">Export Excel</button>
          ${canEdit ? '<button id="dlr-add" class="btn btn-primary" type="button">+ Add Dealer</button>' : ''}
        </div>
      </div>
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th><button class="sort-btn" data-sort="id">ID ↕</button></th>
            <th><button class="sort-btn" data-sort="name">Dealer ↕</button></th>
            <th>Region &amp; Rep</th>
            <th>Terms</th>
            <th class="text-right"><button class="sort-btn" data-sort="out">Outstanding ↕</button></th>
            <th class="text-right"><button class="sort-btn" data-sort="overdue">Overdue ↕</button></th>
            <th>Status</th>
            <th class="text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${
            rows.length === 0
              ? '<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--text-secondary);">No dealers match your filter.</td></tr>'
              : rows
                  .map(
                    (x) => `
            <tr>
              <td class="tabular-nums"><strong>${esc(x.d.id)}</strong></td>
              <td>
                <button class="sort-btn dlr-view-btn" data-id="${esc(x.d.id)}" style="color:var(--indigo);font-weight:600;text-align:left;">${esc(x.d.name)}</button>
                ${x.d.gstin ? `<div style="font-size:11px;color:var(--text-secondary);">GSTIN: ${esc(x.d.gstin)}</div>` : ''}
              </td>
              <td>
                <div>${esc(x.d.region)}</div>
                <div style="font-size:11.5px;color:var(--text-secondary);">${esc(x.d.rep)}</div>
              </td>
              <td>${x.d.terms}d</td>
              <td class="text-right tabular-nums">${esc(inr(x.out))}</td>
              <td class="text-right tabular-nums" style="color:${x.overdue > 0 ? 'var(--danger)' : 'inherit'};font-weight:600;">${esc(inr(x.overdue))}</td>
              <td>${statusBadge(x.d.status || 'Active')}</td>
              <td class="text-right">
                <div style="display:inline-flex;gap:6px;">
                  <button class="btn btn-sm btn-secondary dlr-view-btn" data-id="${esc(x.d.id)}" type="button">View</button>
                  ${canEdit ? `<button class="btn btn-sm btn-secondary dlr-edit-btn" data-id="${esc(x.d.id)}" type="button">Edit</button>` : ''}
                </div>
              </td>
            </tr>`
                  )
                  .join('')
          }
        </tbody>
      </table>
      <div class="pagination">
        <span>Showing ${rows.length} of ${filtered.length} dealers (Page ${page} of ${totalPages})</span>
        <div class="pagination-controls">
          <button id="dlr-prev" class="btn btn-sm btn-secondary" ${page <= 1 ? 'disabled' : ''} type="button">Previous</button>
          <button id="dlr-next" class="btn btn-sm btn-secondary" ${page >= totalPages ? 'disabled' : ''} type="button">Next</button>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#dlr-search')?.addEventListener('input', (e) => {
    searchQ = e.target.value;
    page = 1;
    renderDealers(container, ctx);
  });
  container.querySelector('#dlr-status')?.addEventListener('change', (e) => {
    statusFilter = e.target.value;
    page = 1;
    renderDealers(container, ctx);
  });
  container.querySelector('#dlr-prev')?.addEventListener('click', () => {
    if (page > 1) {
      page--;
      renderDealers(container, ctx);
    }
  });
  container.querySelector('#dlr-next')?.addEventListener('click', () => {
    if (page < totalPages) {
      page++;
      renderDealers(container, ctx);
    }
  });
  container.querySelectorAll('.sort-btn[data-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.sort;
      if (sortKey === k) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      else {
        sortKey = k;
        sortDir = k === 'name' || k === 'id' ? 'asc' : 'desc';
      }
      renderDealers(container, ctx);
    });
  });

  container.querySelector('#dlr-add')?.addEventListener('click', () => openDealerForm(null, state, updateState));
  container.querySelectorAll('.dlr-edit-btn').forEach((b) => {
    b.addEventListener('click', () => {
      const d = state.dealers.find((x) => x.id === b.dataset.id);
      if (d) openDealerForm(d, state, updateState);
    });
  });
  container.querySelectorAll('.dlr-view-btn').forEach((b) => {
    b.addEventListener('click', () => openDealerDetail(b.dataset.id, state, today, canEdit, updateState));
  });
  container.querySelector('#dlr-export')?.addEventListener('click', () => exportDealers(filtered));
}

function openDealerForm(dealer, state, updateState) {
  const isEdit = Boolean(dealer);
  const d = dealer || {
    id: 'D' + String(state.dealers.length + 1).padStart(3, '0'),
    name: '',
    region: REGIONS[0],
    rep: REPS[0],
    terms: 30,
    contactPerson: '',
    phone: '',
    email: '',
    gstin: '',
    creditLimit: 500000,
    status: 'Active',
  };

  openModal({
    title: isEdit ? `Edit Dealer: ${d.name}` : 'Add New Dealer',
    bodyHtml: `
      <div id="dlr-form-err" class="alert alert-error hidden"></div>
      <div class="form-grid-2">
        <label class="field">Dealer ID *
          <input id="f-dlr-id" class="input" value="${esc(d.id)}" ${isEdit ? 'disabled' : ''} />
        </label>
        <label class="field">Business Name *
          <input id="f-dlr-name" class="input" value="${esc(d.name)}" />
        </label>
        <label class="field">Region *
          <select id="f-dlr-region" class="select">
            ${REGIONS.map((r) => `<option value="${esc(r)}" ${d.region === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Assigned Sales Rep *
          <select id="f-dlr-rep" class="select">
            ${REPS.map((r) => `<option value="${esc(r)}" ${d.rep === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Credit Period *
          <select id="f-dlr-terms" class="select">
            <option value="30" ${Number(d.terms) === 30 ? 'selected' : ''}>30 Days</option>
            <option value="45" ${Number(d.terms) === 45 ? 'selected' : ''}>45 Days</option>
            <option value="60" ${Number(d.terms) === 60 ? 'selected' : ''}>60 Days</option>
          </select>
        </label>
        <label class="field">Credit Limit (₹)
          <input id="f-dlr-limit" class="input" type="number" value="${d.creditLimit ?? 500000}" />
        </label>
        <label class="field">GSTIN
          <input id="f-dlr-gstin" class="input" value="${esc(d.gstin || '')}" />
        </label>
        <label class="field">Contact Person
          <input id="f-dlr-contact" class="input" value="${esc(d.contactPerson || '')}" />
        </label>
        <label class="field">Phone
          <input id="f-dlr-phone" class="input" value="${esc(d.phone || '')}" />
        </label>
        <label class="field">Email
          <input id="f-dlr-email" class="input" type="email" value="${esc(d.email || '')}" />
        </label>
      </div>
    `,
    footerHtml: `
      <button id="dlr-cancel" class="btn btn-secondary" type="button">Cancel</button>
      <button id="dlr-save" class="btn btn-primary" type="button">${isEdit ? 'Save Changes' : 'Create Dealer'}</button>
    `,
    onMount: (body, footer) => {
      footer.querySelector('#dlr-cancel').addEventListener('click', closeModal);
      footer.querySelector('#dlr-save').addEventListener('click', () => {
        const payload = {
          ...d,
          id: body.querySelector('#f-dlr-id').value,
          name: body.querySelector('#f-dlr-name').value,
          region: body.querySelector('#f-dlr-region').value,
          rep: body.querySelector('#f-dlr-rep').value,
          terms: Number(body.querySelector('#f-dlr-terms').value),
          creditLimit: Number(body.querySelector('#f-dlr-limit').value) || 0,
          gstin: body.querySelector('#f-dlr-gstin').value.trim(),
          contactPerson: body.querySelector('#f-dlr-contact').value.trim(),
          phone: body.querySelector('#f-dlr-phone').value.trim(),
          email: body.querySelector('#f-dlr-email').value.trim(),
        };
        const res = upsertDealer(state.dealers, payload, isEdit);
        if ('error' in res) {
          const err = body.querySelector('#dlr-form-err');
          err.textContent = res.error;
          err.classList.remove('hidden');
          return;
        }
        closeModal();
        updateState(
          { ...state, dealers: res.dealers },
          isEdit ? 'Updated dealer' : 'Created dealer',
          `${payload.id} (${payload.name})`
        );
      });
    },
  });
}

function openDealerDetail(dealerId, state, today, canEdit, updateState) {
  const d = state.dealers.find((x) => x.id === dealerId);
  if (!d) return;
  const invs = state.invoices
    .filter((i) => i.dealerId === dealerId)
    .map((i) => invoiceRow(state, i, today));
  const invIds = new Set(invs.map((r) => r.inv.id));
  const pays = state.payments.filter((p) => invIds.has(p.invoiceId));
  const fus = state.followups.filter((f) => f.dealerId === dealerId);

  const totalOut = invs.reduce((a, r) => a + r.out, 0);
  const totalOd = invs.reduce((a, r) => a + r.overdue, 0);

  openModal({
    title: `${d.name} (${d.id})`,
    large: true,
    bodyHtml: `
      <div id="dlr-det-err" class="alert alert-error hidden"></div>
      <div class="form-grid-3" style="background:var(--surface-muted);padding:12px;border-radius:8px;">
        <div><div style="font-size:11px;color:var(--text-secondary);">Region / Rep</div><strong>${esc(d.region)} · ${esc(d.rep)}</strong></div>
        <div><div style="font-size:11px;color:var(--text-secondary);">Outstanding</div><strong class="tabular-nums">${esc(inr(totalOut))}</strong></div>
        <div><div style="font-size:11px;color:var(--text-secondary);">Overdue</div><strong class="tabular-nums" style="color:var(--danger);">${esc(inr(totalOd))}</strong></div>
      </div>

      <div>
        <h3 style="font-size:13px;font-weight:700;margin-bottom:6px;">Invoices (${invs.length})</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Invoice</th><th>Date</th><th>Due</th><th class="text-right">Amount</th><th class="text-right">Outstanding</th><th>Status</th></tr></thead>
            <tbody>
              ${
                invs.length === 0
                  ? '<tr><td colspan="6" style="text-align:center;color:var(--text-secondary);">No invoices</td></tr>'
                  : invs
                      .map(
                        (r) => `<tr>
                    <td><strong>${esc(r.inv.id)}</strong></td>
                    <td>${esc(r.inv.date)}</td>
                    <td>${esc(r.inv.due)}</td>
                    <td class="text-right tabular-nums">${esc(inr(r.inv.amount))}</td>
                    <td class="text-right tabular-nums">${esc(inr(r.out))}</td>
                    <td>${statusBadge(r.status)}</td>
                  </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 style="font-size:13px;font-weight:700;margin-bottom:6px;">Payments (${pays.length}) &amp; Follow-ups (${fus.length})</h3>
        <p style="font-size:12.5px;color:var(--text-secondary);">
          Total payments recorded: ${pays.filter((p) => !p.reversed).length} | Completed follow-ups: ${fus.filter((f) => f.done).length}
        </p>
      </div>
    `,
    footerHtml: canEdit
      ? `
      <button id="dlr-archive" class="btn btn-secondary" type="button">${d.status === 'Archived' ? 'Restore Active' : 'Archive Dealer'}</button>
      <button id="dlr-delete" class="btn btn-danger" type="button">Delete</button>
      <button id="dlr-close" class="btn btn-primary" type="button">Close</button>
    `
      : `<button id="dlr-close" class="btn btn-primary" type="button">Close</button>`,
    onMount: (body, footer) => {
      footer.querySelector('#dlr-close').addEventListener('click', closeModal);
      footer.querySelector('#dlr-archive')?.addEventListener('click', () => {
        const nextStatus = d.status === 'Archived' ? 'Active' : 'Archived';
        const dealers = state.dealers.map((x) =>
          x.id === d.id ? { ...x, status: nextStatus } : x
        );
        closeModal();
        updateState({ ...state, dealers }, `Dealer ${nextStatus}`, d.id);
      });
      footer.querySelector('#dlr-delete')?.addEventListener('click', () => {
        const res = deleteDealerSafely(state, d.id);
        if ('error' in res) {
          const err = body.querySelector('#dlr-det-err');
          err.textContent = res.error;
          err.classList.remove('hidden');
          return;
        }
        closeModal();
        updateState({ ...state, dealers: res.dealers }, 'Deleted dealer', d.id);
      });
    },
  });
}

function exportDealers(rows) {
  if (!window.XLSX) return;
  const data = rows.map((x) => ({
    'Dealer ID': x.d.id,
    Name: x.d.name,
    Region: x.d.region,
    'Sales Rep': x.d.rep,
    'Credit Terms (Days)': x.d.terms,
    Outstanding: x.out,
    Overdue: x.overdue,
    Status: x.d.status || 'Active',
  }));
  const ws = window.XLSX.utils.json_to_sheet(data);
  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, 'Dealers');
  window.XLSX.writeFile(wb, 'duebridge-dealers.xlsx');
}
