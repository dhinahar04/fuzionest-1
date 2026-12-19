/**
 * Overview Dashboard module:
 * - 4 KPI cards
 * - Outstanding by Ageing (Chart.js horizontal bar)
 * - Regional Collection vs Overdue (Chart.js grouped vertical bar)
 * - Priority Follow-up Queue (Top 12, sortable)
 * - Recent Activity
 */
import {
  inr,
  invoiceRow,
  ageing,
  BUCKETS,
  summaries,
  missedPromises,
  REPORT_DATE,
} from './credit.js';
import { REGIONS } from './seed.js';
import { esc, priorityBadge } from './ui.js';

let ageingChart = null;
let regionalChart = null;
let sortKey = 'overdue';
let sortDir = 'desc';

export function renderDashboard(container, ctx) {
  const { scoped, state, today, onLogFollowup, onNavigate } = ctx;

  if (!state.dealers.length) {
    container.innerHTML = `
      <div class="empty-state">
        <p><strong>No dealers in your workspace yet.</strong></p>
        <p style="margin-top:6px;">Load the demonstration dataset or run the Setup Wizard to get started.</p>
        <div class="empty-state-actions">
          <button id="dash-go-setup" class="btn btn-primary" type="button">Open Setup Wizard</button>
          <button id="dash-go-data" class="btn btn-secondary" type="button">Data Management</button>
        </div>
      </div>`;
    container.querySelector('#dash-go-setup')?.addEventListener('click', () => onNavigate('setup'));
    container.querySelector('#dash-go-data')?.addEventListener('click', () => onNavigate('data'));
    return;
  }

  const invRows = scoped.invoices.map((i) => invoiceRow(scoped, i, today));
  const totalOut = invRows.reduce((a, r) => a + r.out, 0);
  const totalOverdue = invRows.reduce((a, r) => a + r.overdue, 0);

  const monthPrefix = today.slice(0, 7);
  const collectedMonth = scoped.payments
    .filter((p) => !p.reversed && p.date.startsWith(monthPrefix))
    .reduce((a, p) => a + p.amount, 0);

  const pendingToday = scoped.followups.filter(
    (f) => !f.done && f.scheduledFor <= today
  ).length;
  const missedCount = missedPromises(scoped, today).length;

  const dealerSummaries = summaries(scoped, today).filter((x) => x.out > 0);
  dealerSummaries.sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    if (sortKey === 'name') return a.d.name.localeCompare(b.d.name) * dir;
    if (sortKey === 'level') {
      const rank = { High: 3, Medium: 2, Low: 1 };
      return ((rank[a.level] || 0) - (rank[b.level] || 0)) * dir;
    }
    return ((a[sortKey] || 0) - (b[sortKey] || 0)) * dir;
  });

  const top12 = dealerSummaries.slice(0, 12);
  const recentActs = (state.activities || []).slice(0, 6);

  container.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Total Outstanding</div>
        <div class="kpi-value tabular-nums">${esc(inr(totalOut))}</div>
        <div class="kpi-sub">${scoped.invoices.length} invoices across ${scoped.dealers.length} dealers</div>
      </div>
      <div class="kpi-card kpi-danger">
        <div class="kpi-label">Total Overdue</div>
        <div class="kpi-value tabular-nums">${esc(inr(totalOverdue))}</div>
        <div class="kpi-sub">${invRows.filter((r) => r.overdue > 0).length} overdue invoices</div>
      </div>
      <div class="kpi-card kpi-success">
        <div class="kpi-label">Collected This Month</div>
        <div class="kpi-value tabular-nums">${esc(inr(collectedMonth))}</div>
        <div class="kpi-sub">Period: ${esc(monthPrefix)}</div>
      </div>
      <div class="kpi-card kpi-amber">
        <div class="kpi-label">Follow-ups Pending Today</div>
        <div class="kpi-value tabular-nums">${pendingToday}</div>
        <div class="kpi-sub">${missedCount} missed payment promises</div>
      </div>
    </div>

    <div class="charts-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Outstanding by Ageing</div>
            <div class="card-subtitle">Receivables grouped by days past due</div>
          </div>
        </div>
        <div class="chart-box">
          <canvas id="ageing-chart"></canvas>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Regional Collection vs Overdue</div>
            <div class="card-subtitle">Amounts in ₹ Lakhs across regions</div>
          </div>
        </div>
        <div class="chart-box">
          <canvas id="regional-chart"></canvas>
        </div>
      </div>
    </div>

    <div class="card" style="padding:0; overflow:hidden;">
      <div class="card-header" style="padding:16px 18px 0 18px;">
        <div>
          <div class="card-title">Priority Follow-up Queue (Top 12)</div>
          <div class="card-subtitle">Dealers ranked by overdue balance, days late, and missed promises</div>
        </div>
      </div>
      <div class="table-wrap" style="border:none; box-shadow:none; border-radius:0;">
        <table class="data-table">
          <thead>
            <tr>
              <th><button class="sort-btn" data-sort="name">Dealer ↕</button></th>
              <th>Region / Rep</th>
              <th class="text-right"><button class="sort-btn" data-sort="out">Outstanding ↕</button></th>
              <th class="text-right"><button class="sort-btn" data-sort="overdue">Overdue ↕</button></th>
              <th class="text-right"><button class="sort-btn" data-sort="maxLate">Max Late ↕</button></th>
              <th><button class="sort-btn" data-sort="level">Priority ↕</button></th>
              <th>Reason</th>
              <th class="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            ${
              top12.length === 0
                ? '<tr><td colspan="8" style="text-align:center;color:var(--text-secondary);padding:24px;">No outstanding balances in this scope.</td></tr>'
                : top12
                    .map(
                      (x) => `
              <tr>
                <td>
                  <strong>${esc(x.d.name)}</strong>
                  <div style="font-size:11.5px;color:var(--text-secondary);">${esc(x.d.id)}</div>
                </td>
                <td>
                  <div>${esc(x.d.region)}</div>
                  <div style="font-size:11.5px;color:var(--text-secondary);">${esc(x.d.rep)}</div>
                </td>
                <td class="text-right tabular-nums">${esc(inr(x.out))}</td>
                <td class="text-right tabular-nums" style="color:${x.overdue > 0 ? 'var(--danger)' : 'inherit'};font-weight:600;">${esc(inr(x.overdue))}</td>
                <td class="text-right tabular-nums">${x.maxLate}d</td>
                <td>${priorityBadge(x.level)}</td>
                <td style="font-size:12px;color:var(--text-secondary);max-width:220px;">${esc(x.why.join('; '))}</td>
                <td class="text-right">
                  <button class="btn btn-sm btn-primary dash-fu-btn" data-dealer="${esc(x.d.id)}" type="button">Log Follow-up</button>
                </td>
              </tr>`
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Recent Activity</div>
          <div class="card-subtitle">Latest actions in this workspace</div>
        </div>
      </div>
      <div class="activity-list">
        ${
          recentActs.length === 0
            ? '<div style="color:var(--text-secondary);font-size:13px;">No activity recorded yet.</div>'
            : recentActs
                .map(
                  (a) => `
          <div class="activity-item">
            <div>
              <strong>${esc(a.action)}</strong> — <span>${esc(a.target)}</span>
              <div style="font-size:11.5px;color:var(--text-secondary);">By ${esc(a.actor)} (${esc(a.role)})</div>
            </div>
            <div class="activity-meta">${esc((a.timestamp || '').slice(0, 16).replace('T', ' '))}</div>
          </div>`
                )
                .join('')
        }
      </div>
    </div>
  `;

  // Sort handlers
  container.querySelectorAll('.sort-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.sort;
      if (sortKey === k) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      else {
        sortKey = k;
        sortDir = k === 'name' ? 'asc' : 'desc';
      }
      renderDashboard(container, ctx);
    });
  });

  // Follow-up button handlers
  container.querySelectorAll('.dash-fu-btn').forEach((btn) => {
    btn.addEventListener('click', () => onLogFollowup(btn.dataset.dealer));
  });

  renderCharts(scoped, invRows);
}

function renderCharts(scoped, invRows) {
  if (!window.Chart) return;

  // 1. Ageing Horizontal Bar Chart
  const ageMap = ageing(invRows);
  const ageCtx = document.getElementById('ageing-chart');
  if (ageCtx) {
    if (ageingChart) ageingChart.destroy();
    ageingChart = new window.Chart(ageCtx, {
      type: 'bar',
      data: {
        labels: BUCKETS,
        datasets: [
          {
            label: 'Outstanding',
            data: BUCKETS.map((b) => Math.round(ageMap[b] || 0)),
            backgroundColor: ['#312E81', '#D97706', '#EA580C', '#DC2626'],
            borderRadius: 6,
            barThickness: 26,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (c) => ' ' + inr(c.parsed.x),
            },
          },
        },
        scales: {
          x: {
            ticks: {
              callback: (v) => '₹' + (v / 100000).toFixed(1) + 'L',
            },
            grid: { color: '#F1F5F9' },
          },
          y: {
            grid: { display: false },
          },
        },
      },
    });
  }

  // 2. Regional Collection vs Overdue
  const regCtx = document.getElementById('regional-chart');
  if (regCtx) {
    if (regionalChart) regionalChart.destroy();
    const dealerRegion = new Map(scoped.dealers.map((d) => [d.id, d.region]));
    const invDealer = new Map(scoped.invoices.map((i) => [i.id, i.dealerId]));

    const collectedByReg = Object.fromEntries(REGIONS.map((r) => [r, 0]));
    const overdueByReg = Object.fromEntries(REGIONS.map((r) => [r, 0]));

    scoped.payments.forEach((p) => {
      if (p.reversed) return;
      const reg = dealerRegion.get(invDealer.get(p.invoiceId));
      if (reg && reg in collectedByReg) collectedByReg[reg] += p.amount;
    });

    invRows.forEach((r) => {
      const reg = dealerRegion.get(r.inv.dealerId);
      if (reg && reg in overdueByReg) overdueByReg[reg] += r.overdue;
    });

    regionalChart = new window.Chart(regCtx, {
      type: 'bar',
      data: {
        labels: REGIONS,
        datasets: [
          {
            label: 'Collected (₹L)',
            data: REGIONS.map((r) => Number((collectedByReg[r] / 100000).toFixed(2))),
            backgroundColor: '#312E81',
            borderRadius: 4,
          },
          {
            label: 'Overdue (₹L)',
            data: REGIONS.map((r) => Number((overdueByReg[r] / 100000).toFixed(2))),
            backgroundColor: '#D97706',
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' },
          tooltip: {
            callbacks: {
              label: (c) => ` ${c.dataset.label}: ₹${c.parsed.y}L`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { callback: (v) => '₹' + v + 'L' },
            grid: { color: '#F1F5F9' },
          },
          x: {
            grid: { display: false },
          },
        },
      },
    });
  }
}
