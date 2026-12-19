/**
 * Follow-up Management module:
 * - Tabs: Today, Missed, Upcoming, Completed
 * - Log Follow-up modal with conditional promise fields
 * - Missed commitment tracking
 */
import {
  inr,
  OUTCOMES,
  METHODS,
  addDays,
  invoiceRow,
  missedPromises,
  logFollowup,
} from './credit.js';
import { esc, openModal, closeModal } from './ui.js';

let activeTab = 'Today';

export function renderFollowups(container, ctx) {
  const { scoped, state, today, onLogFollowup } = ctx;
  const dealerMap = new Map(state.dealers.map((d) => [d.id, d]));

  const pending = scoped.followups.filter((f) => !f.done);
  const todayList = pending.filter((f) => f.scheduledFor <= today);
  const upcomingList = pending.filter((f) => f.scheduledFor > today);
  const missedList = missedPromises(scoped, today);
  const completedList = scoped.followups
    .filter((f) => f.done)
    .sort((a, b) => (b.contactDate || '').localeCompare(a.contactDate || ''));

  const tabs = [
    { id: 'Today', label: `Today (${todayList.length})` },
    { id: 'Missed', label: `Missed Promises (${missedList.length})` },
    { id: 'Upcoming', label: `Upcoming (${upcomingList.length})` },
    { id: 'Completed', label: `Completed (${completedList.length})` },
  ];

  const rows =
    activeTab === 'Today'
      ? todayList
      : activeTab === 'Missed'
      ? missedList
      : activeTab === 'Upcoming'
      ? upcomingList
      : completedList.slice(0, 100);

  container.innerHTML = `
    <div class="card">
      <div class="toolbar">
        <div class="tabs" style="border-bottom:none;padding-bottom:0;">
          ${tabs
            .map(
              (t) =>
                `<button class="tab-btn ${activeTab === t.id ? 'active' : ''}" data-tab="${t.id}" type="button">${esc(t.label)}</button>`
            )
            .join('')}
        </div>
        <button id="fu-new-btn" class="btn btn-primary" type="button">+ Log Follow-up</button>
      </div>
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Dealer</th>
            <th>${activeTab === 'Completed' ? 'Contact Date' : activeTab === 'Missed' ? 'Promised Date' : 'Scheduled For'}</th>
            <th>Method / Outcome</th>
            <th>Details</th>
            <th class="text-right">Action</th>
          </tr>
        </thead>
        <tbody>
          ${
            rows.length === 0
              ? `<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--text-secondary);">No ${esc(activeTab.toLowerCase())} follow-ups.</td></tr>`
              : rows
                  .map((f) => {
                    const d = dealerMap.get(f.dealerId);
                    const dateVal =
                      activeTab === 'Completed'
                        ? f.contactDate
                        : activeTab === 'Missed'
                        ? f.promisedDate
                        : f.scheduledFor;
                    return `
              <tr>
                <td>
                  <strong>${esc(d?.name || f.dealerId)}</strong>
                  <div style="font-size:11.5px;color:var(--text-secondary);">${esc(d?.region || '')} · ${esc(d?.rep || '')}</div>
                </td>
                <td>${esc(dateVal || '-')}</td>
                <td>
                  <div>${esc(f.method || 'Scheduled')}</div>
                  <div style="font-size:11.5px;color:var(--text-secondary);">${esc(f.outcome || 'Pending')}</div>
                </td>
                <td style="font-size:12.5px;color:var(--text-secondary);">
                  ${f.invoiceId ? `<div>Invoice: <strong>${esc(f.invoiceId)}</strong> (${esc(inr(f.promisedAmount || 0))})</div>` : ''}
                  ${esc(f.notes || '')}
                </td>
                <td class="text-right">
                  <button class="btn btn-sm btn-primary fu-log-btn" data-dealer="${esc(f.dealerId)}" type="button">Log Follow-up</button>
                </td>
              </tr>`;
                  })
                  .join('')
          }
        </tbody>
      </table>
    </div>
  `;

  container.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      renderFollowups(container, ctx);
    });
  });
  container.querySelector('#fu-new-btn')?.addEventListener('click', () => onLogFollowup(''));
  container.querySelectorAll('.fu-log-btn').forEach((btn) => {
    btn.addEventListener('click', () => onLogFollowup(btn.dataset.dealer));
  });
}

export function openFollowupModal(dealerId, state, today, updateState) {
  const dealers = state.dealers.filter((d) => (d.status || 'Active') === 'Active');
  const selectedId = dealerId || dealers[0]?.id || '';

  const getOpenInvoices = (did) =>
    state.invoices
      .filter((i) => i.dealerId === did)
      .map((i) => invoiceRow(state, i, today))
      .filter((r) => r.out > 0);

  openModal({
    title: 'Log Collection Follow-up',
    bodyHtml: `
      <div id="fu-err" class="alert alert-error hidden"></div>
      <div class="form-grid-2">
        <label class="field">Dealer *
          <select id="f-fu-dealer" class="select">
            ${dealers.map((d) => `<option value="${esc(d.id)}" ${d.id === selectedId ? 'selected' : ''}>${esc(d.name)} (${esc(d.id)})</option>`).join('')}
          </select>
        </label>
        <label class="field">Contact Date *
          <input id="f-fu-date" class="input" type="date" value="${esc(today)}" max="${esc(today)}" />
        </label>
        <label class="field">Contact Method *
          <select id="f-fu-method" class="select">
            ${METHODS.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}
          </select>
        </label>
        <label class="field">Outcome *
          <select id="f-fu-outcome" class="select">
            ${OUTCOMES.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}
          </select>
        </label>
      </div>

      <div id="fu-promise-box" class="form-grid-3" style="background:var(--surface-muted);padding:12px;border-radius:8px;">
        <label class="field">Linked Invoice *
          <select id="f-fu-inv" class="select"></select>
        </label>
        <label class="field">Promised Date *
          <input id="f-fu-pdate" class="input" type="date" value="${esc(addDays(today, 3))}" />
        </label>
        <label class="field">Promised Amount (₹)
          <input id="f-fu-pamt" class="input" type="number" min="1" />
        </label>
      </div>

      <label id="fu-next-wrap" class="field">Next Follow-up Date *
        <input id="f-fu-next" class="input" type="date" value="${esc(addDays(today, 4))}" />
      </label>

      <label class="field">Notes
        <textarea id="f-fu-notes" class="textarea" placeholder="Summary of conversation..."></textarea>
      </label>
    `,
    footerHtml: `
      <button id="fu-cancel" class="btn btn-secondary" type="button">Cancel</button>
      <button id="fu-save" class="btn btn-primary" type="button">Save Follow-up</button>
    `,
    onMount: (body, footer) => {
      const dealerEl = body.querySelector('#f-fu-dealer');
      const outcomeEl = body.querySelector('#f-fu-outcome');
      const promiseBox = body.querySelector('#fu-promise-box');
      const nextWrap = body.querySelector('#fu-next-wrap');
      const invEl = body.querySelector('#f-fu-inv');
      const pAmtEl = body.querySelector('#f-fu-pamt');

      const refreshInvs = () => {
        const open = getOpenInvoices(dealerEl.value);
        invEl.innerHTML = open.length
          ? open
              .map(
                (r) =>
                  `<option value="${esc(r.inv.id)}" data-out="${r.out}">${esc(r.inv.id)} (${esc(inr(r.out))})</option>`
              )
              .join('')
          : '<option value="">No open invoices</option>';
        if (open.length) pAmtEl.value = open[0].out;
      };

      const toggleFields = () => {
        const out = outcomeEl.value;
        promiseBox.classList.toggle('hidden', !out.includes('promised'));
        nextWrap.classList.toggle('hidden', out === 'Payment received');
      };

      dealerEl.addEventListener('change', refreshInvs);
      outcomeEl.addEventListener('change', toggleFields);
      invEl.addEventListener('change', () => {
        const opt = invEl.selectedOptions[0];
        if (opt?.dataset.out) pAmtEl.value = opt.dataset.out;
      });

      refreshInvs();
      toggleFields();

      footer.querySelector('#fu-cancel').addEventListener('click', closeModal);
      footer.querySelector('#fu-save').addEventListener('click', () => {
        const res = logFollowup(
          state,
          {
            dealerId: dealerEl.value,
            contactDate: body.querySelector('#f-fu-date').value,
            method: body.querySelector('#f-fu-method').value,
            outcome: outcomeEl.value,
            notes: body.querySelector('#f-fu-notes').value,
            invoiceId: invEl.value,
            promisedDate: body.querySelector('#f-fu-pdate').value,
            promisedAmount: Number(pAmtEl.value) || undefined,
            nextDate: body.querySelector('#f-fu-next').value,
          },
          today
        );
        if ('error' in res) {
          const err = body.querySelector('#fu-err');
          err.textContent = res.error;
          err.classList.remove('hidden');
          return;
        }
        closeModal();
        updateState(res.state, 'Logged follow-up', dealerEl.value);
      });
    },
  });
}
