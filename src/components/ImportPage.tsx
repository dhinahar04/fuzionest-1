import React, { useState } from 'react'
import { Download, Upload, CheckCircle2, AlertTriangle } from 'lucide-react'
import type { AppState, Role } from '../types'
import {
  IMPORT_CATEGORIES,
  ImportCategory,
  applyImportRows,
  downloadTemplate,
  parseSpreadsheetFile,
  validateImportRows,
  ValidationResult,
} from '../utils/importExport'
import { btnPrimary, btnSecondary, inp } from './ui'

export function ImportPage({
  state,
  role,
  onApplyImport,
  onToast,
}: {
  state: AppState
  role: Role
  onApplyImport: (nextState: AppState, action: string, target: string) => void
  onToast: (msg: string) => void
}) {
  const canImport = role === 'Data Administrator' || role === 'Accounts Team'
  const [cat, setCat] = useState<ImportCategory>('dealers')
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<Record<string, string>[]>([])
  const [validation, setValidation] = useState<ValidationResult | null>(null)
  const [dupMode, setDupMode] = useState<'skip' | 'update'>('skip')
  const [parseErr, setParseErr] = useState('')
  const [summary, setSummary] = useState<{ added: number; updated: number; skipped: number } | null>(null)

  const meta = IMPORT_CATEGORIES.find((c) => c.id === cat)!

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setParseErr('')
    setSummary(null)
    setFileName(file.name)
    const parsed = await parseSpreadsheetFile(file)
    if ('error' in parsed) {
      setParseErr(parsed.error)
      setRows([])
      setValidation(null)
      return
    }
    setRows(parsed.rows)
    setValidation(validateImportRows(cat, parsed.rows, state))
  }

  const handleConfirm = () => {
    if (!validation || !validation.validRows.length) return
    const res = applyImportRows(cat, validation.validRows, dupMode, state)
    onApplyImport(
      res.nextState,
      `Imported ${meta.label}`,
      `${res.added} added, ${res.updated} updated, ${res.skipped} skipped`
    )
    setSummary({ added: res.added, updated: res.updated, skipped: res.skipped })
    onToast(`Import complete: ${res.added} added, ${res.updated} updated.`)
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">Bulk Data Import (Excel & CSV)</h2>
        <p className="mt-1 text-xs text-slate-500">
          Import business records from <code>.xlsx</code> or <code>.csv</code> files. Recommended import order:{' '}
          <b>1. Sales Head → 2. Sales Reps → 3. Accounts Team → 4. Dealers → 5. Invoices → 6. Payments → 7. Follow-ups</b>.
        </p>
        {!canImport && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
            Bulk imports require <b>Data Administrator</b> or <b>Accounts Team</b> role.
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-800">Step 1 & 2: Select Category & Download Template</h3>
          <select
            value={cat}
            onChange={(e) => {
              setCat(e.target.value as ImportCategory)
              setRows([])
              setValidation(null)
              setSummary(null)
              setFileName('')
            }}
            className={inp + ' w-full'}
          >
            {IMPORT_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.order}. {c.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500">{meta.description}</p>
          <div className="text-xs text-slate-600">
            <b>Required/Supported Columns:</b>{' '}
            <span className="font-mono text-[11px]">{meta.columns.join(', ')}</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button onClick={() => downloadTemplate(cat, 'xlsx')} className={btnSecondary + ' gap-1.5 text-xs'}>
              <Download size={14} /> Download Excel (.xlsx)
            </button>
            <button onClick={() => downloadTemplate(cat, 'csv')} className={btnSecondary + ' gap-1.5 text-xs'}>
              <Download size={14} /> Download CSV (.csv)
            </button>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-800">Step 3 & 4: Upload Completed File</h3>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition-colors hover:border-[#0F766E] hover:bg-teal-50/30">
            <Upload size={22} className="text-[#0F766E]" />
            <span className="mt-2 text-sm font-medium text-slate-700">
              {fileName || 'Choose .xlsx or .csv file'}
            </span>
            <span className="mt-0.5 text-xs text-slate-500">Click to browse</span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={!canImport}
              onChange={handleFile}
              className="hidden"
            />
          </label>
          {parseErr && (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {parseErr}
            </p>
          )}
        </div>
      </div>

      {validation && (
        <div className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Step 5–9: Preview & Validation ({rows.length} rows)
            </h3>
            <div className="flex items-center gap-3 text-xs">
              <span className="font-medium text-emerald-700">{validation.validRows.length} valid</span>
              <span className="font-medium text-amber-700">{validation.duplicates.length} duplicates</span>
              <span className="font-medium text-rose-700">{validation.errors.length} errors</span>
            </div>
          </div>

          {validation.errors.length > 0 && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <div className="mb-1 flex items-center gap-1.5 font-semibold">
                <AlertTriangle size={14} /> Validation Errors (these rows will not be imported)
              </div>
              <ul className="max-h-32 list-disc space-y-0.5 overflow-y-auto pl-4">
                {validation.errors.map((e, i) => (
                  <li key={i}>
                    Row {e.row}: {e.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {validation.duplicates.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <span>
                <b>{validation.duplicates.length} matching records</b> already exist. Choose how to handle duplicates:
              </span>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="dupMode"
                    checked={dupMode === 'skip'}
                    onChange={() => setDupMode('skip')}
                  />
                  Skip duplicates
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="dupMode"
                    checked={dupMode === 'update'}
                    onChange={() => setDupMode('update')}
                  />
                  Update existing
                </label>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              disabled={!canImport || validation.validRows.length === 0}
              onClick={handleConfirm}
              className={btnPrimary + ' h-9 px-4 text-sm'}
            >
              Confirm Import ({validation.validRows.length} rows)
            </button>
          </div>
        </div>
      )}

      {summary && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 size={18} className="shrink-0 text-emerald-700" />
          <div>
            <b>Import Summary:</b> {summary.added} added, {summary.updated} updated, {summary.skipped} skipped.
          </div>
        </div>
      )}
    </div>
  )
}
