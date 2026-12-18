import React, { useState } from 'react'
import { Plus, Download } from 'lucide-react'
import type { AppState, Invoice, Role } from '../types'
import { addDays, createInvoiceRecord, inr, invoiceRow } from '../utils/credit'
import { exportRecords } from '../utils/importExport'
import { Badge, Empty, Field, ST, Th, Wrap, btnPrimary, btnSecondary, inp } from './ui'

export function InvoicesPage({
  state,
  v,
  role,
  q,
  onSaveInvoices,
  onToast,
}: {
  state: AppState
  v: AppState
  role: Role
  q: string
  onSaveInvoices: (invoices: Invoice[], action: string, target: string) => void
  onToast: (msg: string) => void
}) {
  const canCreate = role === 'Accounts Team' || role === 'Data Administrator'
  const [showForm, setShowForm] = useState(false)
  const [statusFilter, setStatusFilter] = useState('All')
  const [err, setErr] = useState('')
  const [form, setForm] = useState({
    id: '',
    dealerId: '',
    date: state.company.reportingDate,
    terms: 30,
    amount: '',
    description: '',
    notes: '',
  })

  const activeDealers = state.dealers.filter((d) => d.status !== 'Archived')
  const dname = (id: string) => state.dealers.find((d) => d.id === id)?.name ?? id

  const rows = v.invoices
    .map((i) => invoiceRow(state, i, state.company.reportingDate))
    .filter(
      (r) =>
        (statusFilter === 'All' || r.status === statusFilter) &&
        (!q || (r.inv.id + dname(r.inv.dealerId)).toLowerCase().includes(q.toLowerCase()))
    )
    .sort((a, b) => b.inv.date.localeCompare(a.inv.date))

  const handleDealerChange = (dealerId: string) => {
    const d = state.dealers.find((x) => x.id === dealerId)
    setForm({ ...form, dealerId, terms: d?.terms ?? 30 })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const res = createInvoiceRecord(
      state,
      {
        id: form.id,
        dealerId: form.dealerId,
        date: form.date,
        terms: Number(form.terms),
        amount: Number(form.amount),
        description: form.description,
        notes: form.notes,
      },
      state.company.reportingDate
    )
    if ('error' in res) {
      setErr(res.error)
      return
    }
    onSaveInvoices(res.invoices, 'Created invoice', `${form.id} (${inr(Number(form.amount))})`)
    onToast('Invoice created.')
    setShowForm(false)
    setErr('')
    setForm({
      id: '',
      dealerId: '',
      date: state.company.reportingDate,
      terms: 30,
      amount: '',
      description: '',
      notes: '',
    })
  }

  const computedDue = form.date ? addDays(form.date, Number(form.terms) || 30) : '—'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inp}>
            {['All', 'Overdue', 'Due today', 'Partially paid', 'Not due', 'Paid'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <span className="text-xs font-medium text-slate-500">{rows.length} invoices</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              exportRecords(
                rows.map((r) => ({
                  Invoice: r.inv.id,
                  DealerID: r.inv.dealerId,
                  Dealer: dname(r.inv.dealerId),
                  Date: r.inv.date,
                  Due: r.inv.due,
                  Amount: r.inv.amount,
                  Paid: r.paid,
                  Balance: r.out,
                  Status: r.status,
                })),
                'duebridge-invoices',
                'xlsx'
              )
            }
            className={btnSecondary + ' gap-1.5 text-xs'}
          >
            <Download size={14} /> Export
          </button>
          {canCreate && (
            <button onClick={() => setShowForm(!showForm)} className={btnPrimary + ' h-9 gap-1.5 px-3.5 text-sm'}>
              <Plus size={15} /> Create Invoice
            </button>
          )}
        </div>
      </div>

      {!canCreate && (
        <p className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs text-slate-600">
          Only <b>Accounts Team</b> or <b>Data Administrator</b> can create new invoices.
        </p>
      )}

      {showForm && canCreate && (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border-2 border-[#0F766E]/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Create New Invoice</h3>
            <button type="button" onClick={() => setShowForm(false)} className={btnSecondary}>
              Cancel
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Invoice Number *">
              <input
                required
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                placeholder="e.g. INV-2026-101"
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Dealer *">
              <select
                required
                value={form.dealerId}
                onChange={(e) => handleDealerChange(e.target.value)}
                className={inp + ' w-full'}
              >
                <option value="">Select dealer</option>
                {activeDealers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id} · {d.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Invoice Date *">
              <input
                type="date"
                required
                max={state.company.reportingDate}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Credit Period">
              <select
                value={form.terms}
                onChange={(e) => setForm({ ...form, terms: Number(e.target.value) })}
                className={inp + ' w-full'}
              >
                <option value={30}>30 days</option>
                <option value={45}>45 days</option>
                <option value={60}>60 days</option>
              </select>
            </Field>
            <Field label="Auto-Calculated Due Date">
              <input disabled value={computedDue} className={inp + ' w-full bg-slate-50 text-slate-600'} />
            </Field>
            <Field label="Invoice Amount (₹) *">
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Description">
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Goods / batch details"
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Additional Notes">
              <input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
          </div>
          {err && (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {err}
            </p>
          )}
          <div className="flex justify-end">
            <button type="submit" className={btnPrimary + ' h-9 px-4 text-sm'}>
              Save Invoice
            </button>
          </div>
        </form>
      )}

      {rows.length ? (
        <Wrap>
          <thead className="border-b border-slate-200 bg-slate-50/80">
            <tr>
              <Th>Invoice</Th>
              <Th>Dealer</Th>
              <Th>Date</Th>
              <Th>Due Date</Th>
              <Th right>Amount</Th>
              <Th right>Paid</Th>
              <Th right>Balance</Th>
              <Th right>Days Late</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.slice(0, 50).map((r) => (
              <tr key={r.inv.id} className="hover:bg-slate-50/80">
                <td className="px-3.5 py-2.5 font-mono text-xs font-medium text-slate-800">{r.inv.id}</td>
                <td className="px-3.5 py-2.5 font-medium text-slate-900">{dname(r.inv.dealerId)}</td>
                <td className="px-3.5 py-2.5 text-xs tabular-nums text-slate-600">{r.inv.date}</td>
                <td className="px-3.5 py-2.5 text-xs tabular-nums text-slate-600">{r.inv.due}</td>
                <td className="px-3.5 py-2.5 text-right tabular-nums text-slate-700">{inr(r.inv.amount)}</td>
                <td className="px-3.5 py-2.5 text-right tabular-nums text-emerald-700">{inr(r.paid)}</td>
                <td className="px-3.5 py-2.5 text-right font-medium tabular-nums text-slate-900">{inr(r.out)}</td>
                <td className="px-3.5 py-2.5 text-right tabular-nums text-slate-600">{r.late}</td>
                <td className="px-3.5 py-2.5">
                  <Badge t={r.status} c={ST[r.status]} />
                </td>
              </tr>
            ))}
          </tbody>
        </Wrap>
      ) : (
        <Empty t="No invoices found." />
      )}
    </div>
  )
}
