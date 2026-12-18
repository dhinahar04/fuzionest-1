import React, { useState } from 'react'
import { Download, Upload, Trash2, RotateCcw, Database, AlertTriangle, History } from 'lucide-react'
import type { AppState, Role } from '../types'
import { emptyState, exportBackupJson, parseBackupJson, seedFullState } from '../utils/storage'
import { exportRecords } from '../utils/importExport'
import { Empty, Th, Wrap, btnDanger, btnPrimary, btnSecondary, inp } from './ui'

export function DataManagementPage({
  state,
  role,
  onReplaceState,
  onToast,
}: {
  state: AppState
  role: Role
  onReplaceState: (next: AppState, action: string, target: string) => void
  onToast: (msg: string) => void
}) {
  const isAdmin = role === 'Data Administrator'
  const [resetText, setResetText] = useState('')
  const [showResetBox, setShowResetBox] = useState(false)
  const [clearCat, setClearCat] = useState<'followups' | 'payments' | 'invoices' | 'dealers' | 'employees'>('followups')
  const [restoreErr, setRestoreErr] = useState('')

  const downloadBackup = () => {
    const json = exportBackupJson(state)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `duebridge-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    onToast('Backup downloaded.')
  }

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setRestoreErr('')
    const text = await file.text()
    const res = parseBackupJson(text)
    if ('error' in res) {
      setRestoreErr(res.error)
      return
    }
    onReplaceState(res.state, 'Restored backup', file.name)
    onToast('Backup restored successfully.')
  }

  const handleClearDemo = () => {
    if (!state.isDemo) {
      onToast('Current dataset is not demonstration data.')
      return
    }
    if (!confirm(`Clear demonstration data? This will remove ${state.dealers.length} dealers and ${state.invoices.length} invoices.`)) return
    onReplaceState(emptyState(), 'Cleared demo data', 'Initialized empty workspace')
    onToast('Demo data cleared. Application is now empty.')
  }

  const handleClearCategory = () => {
    if (clearCat === 'dealers' && state.invoices.length > 0) {
      onToast('Cannot clear Dealers while Invoices exist. Clear Invoices first.')
      return
    }
    if (clearCat === 'invoices' && state.payments.length > 0) {
      onToast('Cannot clear Invoices while Payments exist. Clear Payments first.')
      return
    }
    const count = state[clearCat].length
    if (!confirm(`Clear all ${count} ${clearCat} records?`)) return
    onReplaceState({ ...state, [clearCat]: [] }, `Cleared ${clearCat}`, `${count} records removed`)
    onToast(`Cleared ${count} ${clearCat} records.`)
  }

  const handleFullReset = () => {
    if (resetText !== 'RESET') return
    onReplaceState(emptyState(), 'Full application reset', 'All data cleared')
    setResetText('')
    setShowResetBox(false)
    onToast('Application reset to empty dataset.')
  }

  const handleLoadDemo = () => {
    if (!confirm('Load sample demonstration data? This will replace your current workspace data.')) return
    onReplaceState(seedFullState(), 'Loaded sample demo data', '300 dealers, 900 invoices')
    onToast('Sample demonstration data loaded.')
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">Data Management & Settings</h2>
        <p className="mt-1 text-xs text-slate-500">
          Backup, export, clear demo data, or reset the workspace. Data is stored in your browser&apos;s{' '}
          <code>localStorage</code> (browser-specific, single-user prototype storage; not a centralized multi-user database).
        </p>
        {!isAdmin && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
            Destructive actions (clear, reset, restore) are restricted to the <b>Data Administrator</b> role.
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Database size={16} className="text-[#0F766E]" /> Backup & Export
          </h3>
          <div className="flex flex-wrap gap-2">
            <button onClick={downloadBackup} className={btnPrimary + ' h-9 gap-1.5 px-3.5 text-sm'}>
              <Download size={14} /> Download Full Backup (.json)
            </button>
            <button
              onClick={() => exportRecords(state.dealers, 'duebridge-all-dealers', 'xlsx')}
              className={btnSecondary + ' gap-1.5 text-xs'}
            >
              <Download size={14} /> Export Dealers (.xlsx)
            </button>
            <button
              onClick={() => exportRecords(state.invoices, 'duebridge-all-invoices', 'xlsx')}
              className={btnSecondary + ' gap-1.5 text-xs'}
            >
              <Download size={14} /> Export Invoices (.xlsx)
            </button>
          </div>
          <div className="pt-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
              <Upload size={14} /> Restore from Backup (.json)
              <input type="file" accept=".json" disabled={!isAdmin} onChange={handleRestore} className="hidden" />
            </label>
            {restoreErr && <p className="mt-1 text-xs text-rose-700">{restoreErr}</p>}
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <AlertTriangle size={16} className="text-amber-600" /> Workspace Reset & Demo Data
          </h3>
          <div className="flex flex-wrap gap-2">
            <button disabled={!isAdmin} onClick={handleClearDemo} className={btnSecondary + ' gap-1.5 text-xs'}>
              <Trash2 size={14} /> Clear Demo Data Only
            </button>
            <button disabled={!isAdmin} onClick={handleLoadDemo} className={btnSecondary + ' gap-1.5 text-xs'}>
              <RotateCcw size={14} /> Load Sample Demo Data
            </button>
            <button
              disabled={!isAdmin}
              onClick={() => setShowResetBox(!showResetBox)}
              className={btnDanger + ' gap-1.5 text-xs'}
            >
              <Trash2 size={14} /> Reset Entire Application
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <select value={clearCat} onChange={(e) => setClearCat(e.target.value as any)} className={inp + ' text-xs'}>
              <option value="followups">Follow-ups ({state.followups.length})</option>
              <option value="payments">Payments ({state.payments.length})</option>
              <option value="invoices">Invoices ({state.invoices.length})</option>
              <option value="dealers">Dealers ({state.dealers.length})</option>
              <option value="employees">Employees ({state.employees.length})</option>
            </select>
            <button disabled={!isAdmin} onClick={handleClearCategory} className={btnSecondary + ' text-xs'}>
              Clear Selected Category
            </button>
          </div>

          {showResetBox && isAdmin && (
            <div className="mt-3 space-y-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
              <p className="font-semibold">
                Warning: This will permanently delete {state.dealers.length} dealers, {state.invoices.length} invoices,{' '}
                {state.payments.length} payments, {state.followups.length} follow-ups, and {state.employees.length} employees.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={downloadBackup} className={btnSecondary + ' h-8 text-xs'}>
                  Download Backup First
                </button>
                <input
                  value={resetText}
                  onChange={(e) => setResetText(e.target.value)}
                  placeholder="Type RESET to confirm"
                  className={inp + ' h-8 w-44 text-xs'}
                />
                <button
                  disabled={resetText !== 'RESET'}
                  onClick={handleFullReset}
                  className={btnDanger + ' h-8 text-xs'}
                >
                  Confirm Full Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <History size={16} className="text-[#0F766E]" /> Activity & Audit History (Browser-Local)
        </h3>
        {state.activities.length ? (
          <Wrap>
            <thead className="border-b border-slate-200 bg-slate-50/80">
              <tr>
                <Th>Timestamp</Th>
                <Th>Demo User / Role</Th>
                <Th>Action</Th>
                <Th>Affected Record</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.activities.slice(0, 30).map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/80">
                  <td className="px-3.5 py-2 text-xs tabular-nums text-slate-500">
                    {a.timestamp.replace('T', ' ').slice(0, 19)}
                  </td>
                  <td className="px-3.5 py-2 text-xs font-medium text-slate-700">
                    {a.actor} ({a.role})
                  </td>
                  <td className="px-3.5 py-2 text-xs font-semibold text-slate-900">{a.action}</td>
                  <td className="px-3.5 py-2 text-xs text-slate-600">{a.target}</td>
                </tr>
              ))}
            </tbody>
          </Wrap>
        ) : (
          <Empty t="No activity recorded yet." />
        )}
      </section>
    </div>
  )
}
