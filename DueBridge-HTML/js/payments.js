/**
 * Payment Management module:
 * - Record full or partial payment on open invoices
 * - Fill Full Balance button
 * - Payment history with controlled payment reversals
 */
import {
  inr,
  invoiceRow,
  PAYMENT_METHODS,
  recordPaymentFull,
  reversePaymentRecord,
} from './credit.js';
import { esc, statusBadge, openModal, closeModal } from './ui.js';

let searchQ = '';
let page = 1;
const PAGE_SIZE = 25;

export function renderPayments(container, ctx) {
  const { scoped, state, today, role, updateState } = ctx;
  const canRecord = role === 'Data Administrator' || role === 'Accounts Team';

  const invMap = new Map(state.invoices.map((i) => [i.id, i]));
  const dealerMap = new Map(state.dealers.map((d) => [d.id, d]));

  const allPayments = [...scoped.payments]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((p) => {
      if (!searchQ) return true;
      const q = searchQ.toLowerCase();
      const inv = invMap.get(p.invoiceId);
      const d = inv ? dealerMap.get(inv.dealerId) : null;
      return (
        p.id.toLowerCase().includes(q) ||
        p.invoiceId.toLowerCase().includes(q) ||
        (d?.name || '').toLowerCase().includes(q) ||
        (p.reference || '').toLowerCase().includes(q)
      );
    });

  const totalPages = Math.max(1, Math.ceil(allPayments.length / PAGE_SIZE));
  if (page > totalPages) page = totalPages;
  const rows = allPayments.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  container.innerHTML = `
    <div class="card">
      <div class="toolbar">
        <div class="toolbar-group">
          <input id="pay-search" class="input" style="width:260px;" type="search" placeholder="Search payment, invoice, dealer, ref..." value="${esc(searchQ)}" />
        </div>
        <div class="toolbar-group">
          ${canRecord ? '<button id="pay-add" class="btn btn-primary" type="button">+ Record Payment</button>' : ''}
        </div>
      </div>
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Payment ID</th>
            <th>Date</th>
            <th>Invoice / Dealer</th>
            <th>Method &amp; Ref</th>
            <th class="text-right">Amount</th>
            <th>Status</th>
            <th class="text-right">Action</th>
          </tr>
        </thead>
        <tbody>
          ${
            rows.length === 0
              ? '<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--text-secondary);">No payments found.</td></tr>'
              : rows
                  .map((p) => {
                    const inv = invMap.get(p.invoiceId);
                    const d = inv ? dealerMap.get(inv.dealerId) : null;
                    return `
              <tr style="${p.reversed ? 'opacity:0.6;' : ''}">
                <td><strong>${esc(p.id)}</strong></td>
                <td>${esc(p.date)}</td>
                <td>
                  <div><strong>${esc(p.invoiceId)}</strong></div>
                  <div style="font-size:11.5px;color:var(--text-secondary);">${esc(d?.name || '')}</div>
                </td>
                <td>
                  <div>${esc(p.method || 'Bank Transfer')}</div>
                  ${p.reference ? `<div style="font-size:11.5px;color:var(--text-secondary);">Ref: ${esc(p.reference)}</div>` : ''}
                </td>
                <td class="text-right tabular-nums" style="font-weight:600;">${esc(inr(p.amount))}</td>
                <td>${p.reversed ? statusBadge('Archived').replace('Archived', 'Reversed') : statusBadge('Paid').replace('Paid', 'Cleared')}</td>
                <td class="text-right">
                  ${
                    canRecord && !p.reversed
                      ? `<button class="btn btn-sm btn-secondary pay-rev-btn" data-id="${esc(p.id)}" type="button">Reverse</button>`
                      : '<span style="color:var(--text-muted);font-size:12px;">—</span>'
                  }
                </td>
              </tr>`;
                  })
                  .join('')
          }
        </tbody>
      </table>
      <div class="pagination">
        <span>Showing ${rows.length} of ${allPayments.length} payments (Page ${page} of ${totalPages})</span>
        <div class="pagination-controls">
          <button id="pay-prev" class="btn btn-sm btn-secondary" ${page <= 1 ? 'disabled' : ''} type="button">Previous</button>
          <button id="pay-next" class="btn btn-sm btn-secondary" ${page >= totalPages ? 'disabled' : ''} type="button">Next</button>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#pay-search')?.addEventListener('input', (e) => {
    searchQ = e.target.value;
    page = 1;
    renderPayments(container, ctx);
  });
  container.querySelector('#pay-prev')?.addEventListener('click', () => {
    if (page > 1) {
      page--;
      renderPayments(container, ctx);
    }
  });
  container.querySelector('#pay-next')?.addEventListener('click', () => {
    if (page < totalPages) {
      page++;
      renderPayments(container, ctx);
    }
  });
  container.querySelector('#pay-add')?.addEventListener('click', () => openRecordPayment(state, today, updateState));
  container.querySelectorAll('.pay-rev-btn').forEach((btn) => {
    btn.addEventListener('click', () => openReversePayment(btn.dataset.id, state, updateState));
  });
}

function openRecordPayment(state, today, updateState) {
  const dealerMap = new Map(state.dealers.map((d) => [d.id, d]));
  const openInvs = state.invoices
    .map((i) => ({ ...invoiceRow(state, i, today), dealerName: dealerMap.get(i.dealerId)?.name || i.dealerId }))
    .filter((r) => r.out > 0);

  if (!openInvs.length) {
    openModal({
      title: 'Record Payment',
      bodyHtml: '<p>All invoices are fully paid.</p>',
      footerHtml: '<button id="pay-ok" class="btn btn-primary" type="button">Close</button>',
      onMount: (_, f) => f.querySelector('#pay-ok').addEventListener('click', closeModal),
    });
    return;
  }

  openModal({
    title: 'Record Payment',
    bodyHtml: `
      <div id="pay-err" class="alert alert-error hidden"></div>
      <label class="field">Open Invoice *
        <select id="f-pay-inv" class="select">
          ${openInvs.map((r) => `<option value="${esc(r.inv.id)}" data-out="${r.out}" data-date="${r.inv.date}">${esc(r.inv.id)} — ${esc(r.dealerName)} (Bal: ${esc(inr(r.out))})</option>`).join('')}
        </select>
      </label>
      <div class="form-grid-2">
        <label class="field">Amount (₹) *
          <div style="display:flex;gap:6px;">
            <input id="f-pay-amt" class="input" type="number" min="1" step="0.01" value="${openInvs[0].out}" />
            <button id="f-pay-full" class="btn btn-secondary" type="button" title="Fill full balance">Full</button>
          </div>
        </label>
        <label class="field">Payment Date *
          <input id="f-pay-date" class="input" type="date" value="${esc(today)}" max="${esc(today)}" />
        </label>
        <label class="field">Payment Method *
          <select id="f-pay-method" class="select">
            ${PAYMENT_METHODS.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Transaction Reference
          <input id="f-pay-ref" class="input" placeholder="UTR / Cheque #" />
        </label>
      </div>
      <label class="field">Remarks
        <textarea id="f-pay-rem" class="textarea" placeholder="Optional remarks..."></textarea>
      </label>
    `,
    footerHtml: `
      <button id="pay-cancel" class="btn btn-secondary" type="button">Cancel</button>
      <button id="pay-save" class="btn btn-primary" type="button">Record Payment</button>
    `,
    onMount: (body, footer) => {
      const invEl = body.querySelector('#f-pay-inv');
      const amtEl = body.querySelector('#f-pay-amt');

      body.querySelector('#f-pay-full').addEventListener('click', () => {
        const opt = invEl.selectedOptions[0];
        if (opt?.dataset.out) amtEl.value = opt.dataset.out;
      });

      invEl.addEventListener('change', () => {
        const opt = invEl.selectedOptions[0];
        if (opt?.dataset.out) amtEl.value = opt.dataset.out;
      });

      footer.querySelector('#pay-cancel').addEventListener('click', closeModal);
      footer.querySelector('#pay-save').addEventListener('click', () => {
        const res = recordPaymentFull(
          state,
          {
            invoiceId: invEl.value,
            amount: Number(amtEl.value),
            date: body.querySelector('#f-pay-date').value,
            method: body.querySelector('#f-pay-method').value,
            reference: body.querySelector('#f-pay-ref').value,
            remarks: body.querySelector('#f-pay-rem').value,
          },
          today
        );
        if ('error' in res) {
          const err = body.querySelector('#pay-err');
          err.textContent = res.error;
          err.classList.remove('hidden');
          return;
        }
        closeModal();
        updateState(
          { ...state, payments: res.payments },
          'Recorded payment',
          `${invEl.value} (${inr(Number(amtEl.value))})`
        );
      });
    },
  });
}

function openReversePayment(paymentId, state, updateState) {
  openModal({
    title: `Reverse Payment ${paymentId}`,
    bodyHtml: `
      <div id="rev-err" class="alert alert-error hidden"></div>
      <div class="alert alert-warning">Reversing a payment restores the invoice outstanding balance.</div>
      <label class="field">Reversal Reason *
        <textarea id="f-rev-reason" class="textarea" placeholder="e.g. Cheque bounced / Duplicate entry"></textarea>
      </label>
    `,
    footerHtml: `
      <button id="rev-cancel" class="btn btn-secondary" type="button">Cancel</button>
      <button id="rev-save" class="btn btn-danger" type="button">Confirm Reversal</button>
    `,
    onMount: (body, footer) => {
      footer.querySelector('#rev-cancel').addEventListener('click', closeModal);
      footer.querySelector('#rev-save').addEventListener('click', () => {
        const res = reversePaymentRecord(
          state.payments,
          paymentId,
          body.querySelector('#f-rev-reason').value
        );
        if ('error' in res) {
          const err = body.querySelector('#rev-err');
          err.textContent = res.error;
          err.classList.remove('hidden');
          return;
        }
        closeModal();
        updateState({ ...state, payments: res.payments }, 'Reversed payment', paymentId);
      });
    },
  });
}
