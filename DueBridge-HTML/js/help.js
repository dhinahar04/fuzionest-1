/**
 * Help & Documentation module.
 */
export function renderHelp(container) {
  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">DueBridge — User Guide &amp; Business Rules</div>
          <div class="card-subtitle">Dealer Credit &amp; Collections Management System (HTML5 / CSS3 / Vanilla JS)</div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:14px;font-size:13.5px;line-height:1.6;">
        <div>
          <h3 style="font-size:14px;font-weight:700;color:var(--navy);">1. Credit &amp; Overdue Rules</h3>
          <p style="color:var(--text-secondary);">
            An invoice is <strong>Overdue</strong> only when its due date is strictly before the reporting date (default <code>2026-12-15</code>).
            An invoice due today is marked <strong>Due today</strong> and is not counted as overdue.
          </p>
        </div>

        <div>
          <h3 style="font-size:14px;font-weight:700;color:var(--navy);">2. Priority Queue Rules</h3>
          <ul style="margin-left:18px;color:var(--text-secondary);">
            <li><strong>High:</strong> Overdue &gt; 30 days, missed payment promise, or overdue balance &ge; ₹1,00,000.</li>
            <li><strong>Medium:</strong> Overdue &le; 30 days or payment due today.</li>
            <li><strong>Low:</strong> Not yet due with no missed promises.</li>
          </ul>
        </div>

        <div>
          <h3 style="font-size:14px;font-weight:700;color:var(--navy);">3. Running Locally (No Build Required)</h3>
          <p style="color:var(--text-secondary);">
            Open <code>DueBridge-HTML/index.html</code> using VS Code Live Server or any static HTTP server (e.g., <code>python3 -m http.server 8080</code>).
            All data is persisted locally in browser <code>localStorage</code> under key <code>duebridge-app-v2</code>.
          </p>
        </div>
      </div>
    </div>
  `;
}
