/**
 * Excel & CSV Import/Export module using SheetJS (XLSX).
 * Supports Dealers, Invoices, and Payments templates, validation, preview, and import.
 */
import { addDays, upsertDealer, createInvoiceRecord, recordPaymentFull } from './credit.js';
import { esc } from './ui.js';

let category = 'dealers';
let previewRows = [];
let validationErrors = [];
let duplicateMode = 'skip'; // 'skip' | 'update'

const TEMPLATES = {
  dealers: [
    { id: 'D901', name: 'Sample Traders', region: 'Chennai', rep: 'Arun Kumar', terms: 30, gstin: '33AAAAA0000A1Z5' },
  ],
  invoices: [
    { id: 'INV-9001', dealerId: 'D001', date: '2026-12-01', terms: 30, amount: 75000, description: 'Cement supply' },
  ],
  payments: [
    { invoiceId: 'INV-D001-1', date: '2026-12-10', amount: 25000, method: 'UPI', reference: 'UTR-990011' },
  ],
};

export function renderImportExport(container, ctx) {
  const { state, today, updateState } = ctx;

  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Import Data (Excel / CSV)</div>
          <div class="card-subtitle">Download templates, upload .xlsx/.csv files, validate rows, and import</div>
        </div>
      </div>

      <div class="form-grid-3" style="margin-bottom:16px;">
        <label class="field">Import Category
          <select id="imp-cat" class="select">
            <option value="dealers" ${category === 'dealers' ? 'selected' : ''}>Dealers</option>
            <option value="invoices" ${category === 'invoices' ? 'selected' : ''}>Invoices</option>
            <option value="payments" ${category === 'payments' ? 'selected' : ''}>Payments</option>
          </select>
        </label>
        <label class="field">Duplicate Handling
          <select id="imp-dup" class="select">
            <option value="skip" ${duplicateMode === 'skip' ? 'selected' : ''}>Skip duplicate records</option>
            <option value="update" ${duplicateMode === 'update' ? 'selected' : ''}>Update existing records (Dealers)</option>
          </select>
        </label>
        <div class="field">Templates
          <div style="display:flex;gap:8px;">
            <button id="imp-dl-xlsx" class="btn btn-secondary" type="button">Excel Template</button>
            <button id="imp-dl-csv" class="btn btn-secondary" type="button">CSV Template</button>
          </div>
        </div>
      </div>

      <div style="border:2px dashed var(--border);border-radius:10px;padding:24px;text-align:center;background:var(--surface-muted);">
        <input id="imp-file" type="file" accept=".xlsx,.xls,.csv" style="margin-bottom:8px;" />
        <p style="font-size:12.5px;color:var(--text-secondary);">Upload an Excel (.xlsx) or CSV (.csv) file matching the template columns.</p>
      </div>
    </div>

    <div id="imp-status-area"></div>
  `;

  container.querySelector('#imp-cat')?.addEventListener('change', (e) => {
    category = e.target.value;
    previewRows = [];
    validationErrors = [];
    renderImportExport(container, ctx);
  });

  container.querySelector('#imp-dup')?.addEventListener('change', (e) => {
    duplicateMode = e.target.value;
  });

  container.querySelector('#imp-dl-xlsx')?.addEventListener('click', () => downloadTemplate('xlsx'));
  container.querySelector('#imp-dl-csv')?.addEventListener('click', () => downloadTemplate('csv'));

  container.querySelector('#imp-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file || !window.XLSX) return;
    const buf = await file.arrayBuffer();
    const wb = window.XLSX.read(buf, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    previewRows = window.XLSX.utils.sheet_to_json(ws, { defval: '' });
    renderPreview(container.querySelector('#imp-status-area'), state, today, updateState);
  });

  if (previewRows.length) {
    renderPreview(container.querySelector('#imp-status-area'), state, today, updateState);
  }
}

function downloadTemplate(ext) {
  if (!window.XLSX) return;
  const ws = window.XLSX.utils.json_to_sheet(TEMPLATES[category]);
  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, category);
  window.XLSX.writeFile(wb, `duebridge-${category}-template.${ext}`);
}

function renderPreview(area, state, today, updateState) {
  if (!previewRows.length) {
    area.innerHTML = '';
    return;
  }
  const cols = Object.keys(previewRows[0]);
  area.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Preview (${previewRows.length} rows)</div>
          <div class="card-subtitle">Review parsed rows before confirming import</div>
        </div>
        <button id="imp-confirm" class="btn btn-primary" type="button">Confirm Import</button>
      </div>
      <div id="imp-result" class="hidden" style="margin-bottom:12px;"></div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
          <tbody>
            ${previewRows
              .slice(0, 15)
              .map((r) => `<tr>${cols.map((c) => `<td>${esc(r[c])}</td>`).join('')}</tr>`)
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  area.querySelector('#imp-confirm')?.addEventListener('click', () => {
    let nextState = { ...state };
    let success = 0;
    const errors = [];

    previewRows.forEach((row, idx) => {
      if (category === 'dealers') {
        const exists = nextState.dealers.some((d) => d.id === String(row.id).trim());
        if (exists && duplicateMode === 'skip') return;
        const res = upsertDealer(
          nextState.dealers,
          {
            id: String(row.id || ''),
            name: String(row.name || ''),
            region: String(row.region || ''),
            rep: String(row.rep || ''),
            terms: Number(row.terms) || 30,
            gstin: String(row.gstin || ''),
          },
          exists && duplicateMode === 'update'
        );
        if ('error' in res) errors.push(`Row ${idx + 1}: ${res.error}`);
        else {
          nextState.dealers = res.dealers;
          success++;
        }
      } else if (category === 'invoices') {
        const res = createInvoiceRecord(
          nextState,
          {
            id: String(row.id || ''),
            dealerId: String(row.dealerId || ''),
            date: String(row.date || ''),
            terms: Number(row.terms) || 30,
            amount: Number(row.amount),
            description: String(row.description || ''),
          },
          today
        );
        if ('error' in res) errors.push(`Row ${idx + 1}: ${res.error}`);
        else {
          nextState.invoices = res.invoices;
          success++;
        }
      } else if (category === 'payments') {
        const res = recordPaymentFull(
          nextState,
          {
            invoiceId: String(row.invoiceId || ''),
            date: String(row.date || ''),
            amount: Number(row.amount),
            method: String(row.method || 'Bank Transfer (NEFT/RTGS)'),
            reference: String(row.reference || ''),
          },
          today
        );
        if ('error' in res) errors.push(`Row ${idx + 1}: ${res.error}`);
        else {
          nextState.payments = res.payments;
          success++;
        }
      }
    });

    const resBox = area.querySelector('#imp-result');
    resBox.className = errors.length ? 'alert alert-warning' : 'alert alert-success';
    resBox.innerHTML = `<strong>Import complete:</strong> ${success} succeeded, ${errors.length} failed.${
      errors.length ? `<div style="margin-top:6px;font-size:12px;">${errors.slice(0, 5).map(esc).join('<br>')}</div>` : ''
    }`;
    resBox.classList.remove('hidden');

    if (success > 0) {
      updateState(nextState, `Imported ${category}`, `${success} records`);
    }
  });
}
