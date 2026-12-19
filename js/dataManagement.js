/**
 * Data Management & Backup module:
 * - Download JSON backup
 * - Restore JSON backup with validation
 * - Clear Demo Data only
 * - Restore Demo Data
 * - Reset Entire Application (requires typing RESET)
 * - Activity Log viewer
 */
import {
  emptyState,
  seedFullState,
  downloadJsonBackup,
  validateBackupPayload,
} from './storage.js';
import { esc, openModal, closeModal } from './ui.js';

export function renderDataManagement(container, ctx) {
  const { state, updateState } = ctx;

  container.innerHTML = `
    <div class="charts-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Backup &amp; Restore</div>
            <div class="card-subtitle">Export or restore your complete DueBridge workspace as JSON</div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <button id="dm-backup" class="btn btn-primary" type="button">Download Full JSON Backup</button>
          <div style="border:1px solid var(--border);border-radius:8px;padding:12px;background:var(--surface-muted);">
            <div style="font-size:12.5px;font-weight:600;margin-bottom:6px;">Restore from JSON Backup</div>
            <input id="dm-restore-file" type="file" accept=".json" />
          </div>
          <div id="dm-msg" class="hidden"></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Workspace Data Controls</div>
            <div class="card-subtitle">Manage demonstration data or reset workspace</div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button id="dm-clear-demo" class="btn btn-secondary" type="button">Clear Demo Data Only</button>
          <button id="dm-restore-demo" class="btn btn-secondary" type="button">Restore Demonstration Dataset (300 Dealers)</button>
          <button id="dm-reset-all" class="btn btn-danger" type="button">Reset Entire Application</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Activity Log (${(state.activities || []).length})</div>
          <div class="card-subtitle">Audit trail of workspace changes</div>
        </div>
      </div>
      <div class="activity-list">
        ${
          (state.activities || []).length === 0
            ? '<div style="color:var(--text-secondary);font-size:13px;">No activity recorded.</div>'
            : (state.activities || [])
                .slice(0, 20)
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

  container.querySelector('#dm-backup')?.addEventListener('click', () => {
    downloadJsonBackup(state);
  });

  container.querySelector('#dm-restore-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const msg = container.querySelector('#dm-msg');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = validateBackupPayload(parsed);
      if ('error' in res) {
        msg.className = 'alert alert-error';
        msg.textContent = res.error;
        msg.classList.remove('hidden');
        return;
      }
      updateState(res.state, 'Restored JSON backup', file.name);
    } catch {
      msg.className = 'alert alert-error';
      msg.textContent = 'Invalid JSON file.';
      msg.classList.remove('hidden');
    }
  });

  container.querySelector('#dm-clear-demo')?.addEventListener('click', () => {
    if (!state.isDemo) {
      const msg = container.querySelector('#dm-msg');
      msg.className = 'alert alert-warning';
      msg.textContent = 'Current workspace is not marked as demo data.';
      msg.classList.remove('hidden');
      return;
    }
    updateState(emptyState(), 'Cleared demonstration data', 'Empty workspace');
  });

  container.querySelector('#dm-restore-demo')?.addEventListener('click', () => {
    updateState(seedFullState(), 'Restored demonstration dataset', '300 dealers, 900 invoices');
  });

  container.querySelector('#dm-reset-all')?.addEventListener('click', () => {
    openModal({
      title: 'Reset Entire Application',
      bodyHtml: `
        <div class="alert alert-error">This will permanently clear all dealers, invoices, payments, follow-ups, and employees from this browser.</div>
        <label class="field">Type <strong>RESET</strong> to confirm:
          <input id="dm-reset-input" class="input" placeholder="RESET" />
        </label>
      `,
      footerHtml: `
        <button id="dm-reset-cancel" class="btn btn-secondary" type="button">Cancel</button>
        <button id="dm-reset-confirm" class="btn btn-danger" type="button">Confirm Reset</button>
      `,
      onMount: (body, footer) => {
        footer.querySelector('#dm-reset-cancel').addEventListener('click', closeModal);
        footer.querySelector('#dm-reset-confirm').addEventListener('click', () => {
          if (body.querySelector('#dm-reset-input').value.trim() !== 'RESET') return;
          closeModal();
          updateState(emptyState(), 'Reset entire application', 'All data cleared');
        });
      },
    });
  });
}
