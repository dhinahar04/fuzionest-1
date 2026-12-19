/**
 * Invoice Management module:
 * - Create invoice with automatic due date calculation
 * - Filter by status and search query
 * - Export to Excel
 */
import { inr, invoiceRow, addDays, createInvoiceRecord } from './credit.js';
import { esc, statusBadge, openModal, closeModal } from './ui.js';

let searchQ = '';
let statusFilter = 'All';
let page = 1;
const PAGE_SIZE = 25;

export function renderInvoices(container, ctx) {
  const { scoped, state, today, role, updateState } = ctx;
  const canCreate = role === 'Data Administrator' || role === 'Accounts Team';

  const dealerMap = new Map(state.dealers.map((d) => [d.id, d]));
  const allRows = scoped.invoices
    .map((inv) => ({
      ...invoiceRow(scoped, inv, today),
      dealerName: dealerMap.get(inv.dealerId)?.name || inv.dealerId,
    }))
    .filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (searchQ) {
        const q = searchQ.toLowerCase();
        return (
          r.inv.id.toLowerCase().includes(q) ||
          r.dealerName.toLowerCase().includes(q) ||
          r.inv.dealerId.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => b.inv.date.localeCompare(a.inv.date));

  const totalPages = Math.max(1, Math.ceil(allRows.length / PAGE_SIZE));
  if (page > totalPages) page = totalPages;
  const rows = allRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  container.innerHTML = `
    <div class="card">
      <div class="toolbar">
        <div class="toolbar-group">
          <input id="inv-search" class="input" style="width:240px;" type="search" placeholder="Search invoice # or dealer..." value="${esc(searchQ)}" />
          <select id="inv-status" class="select" style="width:170px;">
            ${['All', 'Overdue', 'Due today', 'Partially paid', 'Not due', 'Paid']
              .map((s) => `<option value="${s}" ${statusFilter === s ? 'selected' : ''}>${s === 'All' ? 'All Statuses' : s}</option>`)
              .join('')}
          </select>
        </div>
        <div class="toolbar-group">
          <button id="inv-export" class="btn btn-secondary" type="button">Export Excel</button>
          ${canCreate ? '<button id="inv-add" class="btn btn-primary" type="button">+ Create Invoice</button>' : ''}
        </div>
      </div>
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Invoice #</th>
            <th>Dealer</th>
            <th>Invoice Date</th>
            <th>Due Date</th>
            <th class="text-right">Amount</th>
            <th class="text-right">Paid</th>
            <th class="text-right">Outstanding</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${
            rows.length === 0
              ? '<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--text-secondary);">No invoices match your filter.</td></tr>'
              : rows
                  .map(
                    (r) => `
            <tr>
              <td><strong>${esc(r.inv.id)}</strong></td>
              <td>
                <div>${esc(r.dealerName)}</div>
                <div style="font-size:11.5px;color:var(--text-secondary);">${esc(r.inv.dealerId)}</div>
              </td>
              <td>${esc(r.inv.date)}</td>
              <td>${esc(r.inv.due)}${r.late > 0 ? ` <span style="color:var(--danger);font-size:11px;">(${r.late}d late)</span>` : ''}</td>
              <td class="text-right tabular-nums">${esc(inr(r.inv.amount))}</td>
              <td class="text-right tabular-nums">${esc(inr(r.paid))}</td>
              <td class="text-right tabular-nums" style="font-weight:600;">${esc(inr(r.out))}</td>
              <td>${statusBadge(r.status)}</td>
            </tr>`
                  )
                  .join('')
          }
        </tbody>
      </table>
      <div class="pagination">
        <span>Showing ${rows.length} of ${allRows.length} invoices (Page ${page} of ${totalPages})</span>
        <div class="pagination-controls">
          <button id="inv-prev" class="btn btn-sm btn-secondary" ${page <= 1 ? 'disabled' : ''} type="button">Previous</button>
          <button id="inv-next" class="btn btn-sm btn-secondary" ${page >= totalPages ? 'disabled' : ''} type="button">Next</button>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#inv-search')?.addEventListener('input', (e) => {
    searchQ = e.target.value;
    page = 1;
    renderInvoices(container, ctx);
  });
  container.querySelector('#inv-status')?.addEventListener('change', (e) => {
    statusFilter = e.target.value;
    page = 1;
    renderInvoices(container, ctx);
  });
  container.querySelector('#inv-prev')?.addEventListener('click', () => {
    if (page > 1) {
      page--;
      renderInvoices(container, ctx);
    }
  });
  container.querySelector('#inv-next')?.addEventListener('click', () => {
    if (page < totalPages) {
      page++;
      renderInvoices(container, ctx);
    }
  });
  container.querySelector('#inv-add')?.addEventListener('click', () => openCreateInvoice(state, today, updateState));
  container.querySelector('#inv-export')?.addEventListener('click', () => {
    if (!window.XLSX) return;
    const data = allRows.map((r) => ({
      'Invoice #': r.inv.id,
      'Dealer ID': r.inv.dealerId,
      'Dealer Name': r.dealerName,
      'Invoice Date': r.inv.date,
      'Due Date': r.inv.due,
      Amount: r.inv.amount,
      Paid: r.paid,
      Outstanding: r.out,
      Status: r.status,
    }));
    const ws = window.XLSX.utils.json_to_sheet(data);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, 'Invoices');
    window.XLSX.writeFile(wb, 'duebridge-invoices.xlsx');
  });
}

function openCreateInvoice(state, today, updateState) {
  const activeDealers = state.dealers.filter((d) => (d.status || 'Active') === 'Active');
  const defaultDealer = activeDealers[0];

  openModal({
    title: 'Create New Invoice',
    bodyHtml: `
      <div id="inv-form-err" class="alert alert-error hidden"></div>
      <div class="form-grid-2">
        <label class="field">Invoice Number *
          <input id="f-inv-id" class="input" value="INV-${String(state.invoices.length + 1).padStart(4, '0')}" />
        </label>
        <label class="field">Dealer *
          <select id="f-inv-dealer" class="select">
            ${activeDealers.map((d) => `<option value="${esc(d.id)}" data-terms="${d.terms}">${esc(d.name)} (${esc(d.id)})</option>`).join('')}
          </select>
        </label>
        <label class="field">Invoice Date *
          <input id="f-inv-date" class="input" type="date" value="${esc(today)}" max="${esc(today)}" />
        </label>
        <label class="field">Credit Period (Days) *
          <select id="f-inv-terms" class="select">
            <option value="30" ${defaultDealer?.terms === 30 ? 'selected' : ''}>30 Days</option>
            <option value="45" ${defaultDealer?.terms === 45 ? 'selected' : ''}>45 Days</option>
            <option value="60" ${defaultDealer?.terms === 60 ? 'selected' : ''}>60 Days</option>
          </select>
        </label>
        <label class="field">Invoice Amount (₹) *
          <input id="f-inv-amt" class="input" type="number" min="1" step="1" placeholder="e.g. 125000" />
        </label>
        <label class="field">Calculated Due Date
          <input id="f-inv-due" class="input" value="${esc(addDays(today, defaultDealer?.terms || 30))}" disabled />
        </label>
      </div>
      <label class="field">Notes / Description
        <textarea id="f-inv-notes" class="textarea" placeholder="Optional invoice description..."></textarea>
      </label>
    `,
    footerHtml: `
      <button id="inv-cancel" class="btn btn-secondary" type="button">Cancel</button>
      <button id="inv-save" class="btn btn-primary" type="button">Create Invoice</button>
    `,
    onMount: (body, footer) => {
      const dateEl = body.querySelector('#f-inv-date');
      const termsEl = body.querySelector('#f-inv-terms');
      const dueEl = body.querySelector('#f-inv-due');
      const dealerEl = body.querySelector('#f-inv-dealer');

      const updateDue = () => {
        if (dateEl.value) {
          dueEl.value = addDays(dateEl.value, Number(termsEl.value) || 30);
        }
      };

      dealerEl.addEventListener('change', () => {
        const opt = dealerEl.selectedOptions[0];
        if (opt?.dataset.terms) termsEl.value = opt.dataset.terms;
        updateDue();
      });
      dateEl.addEventListener('change', updateDue);
      termsEl.addEventListener('change', updateDue);

      footer.querySelector('#inv-cancel').addEventListener('click', closeModal);
      footer.querySelector('#inv-save').addEventListener('click', () => {
        const res = createInvoiceRecord(
          state,
          {
            id: body.querySelector('#f-inv-id').value,
            dealerId: dealerEl.value,
            date: dateEl.value,
            terms: Number(termsEl.value),
            amount: Number(body.querySelector('#f-inv-amt').value),
            notes: body.querySelector('#f-inv-notes').value,
          },
          today
        );
        if ('error' in res) {
          const err = body.querySelector('#inv-form-err');
          err.textContent = res.error;
          err.classList.remove('hidden');
          return;
        }
        closeModal();
        updateState(
          { ...state, invoices: res.invoices },
          'Created invoice',
          body.querySelector('#f-inv-id').value
        );
      });
    },
  });
}
