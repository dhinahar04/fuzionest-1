import React, { useState } from 'react'
import { Plus, Edit2, Archive, Trash2, Download } from 'lucide-react'
import type { AppState, Dealer, Role } from '../types'
import { REGIONS, REPS } from '../data/seed'
import { deleteDealerSafely, inr, invoiceRow, missedPromises, upsertDealer } from '../utils/credit'
import { exportRecords } from '../utils/importExport'
import { Badge, Empty, Field, LV, Lv, ST, Th, Wrap, btnPrimary, btnSecondary, inp } from './ui'

export function DealersPage({
  state,
  v,
  sum,
  q,
  role,
  dealerId,
  setDealerId,
  go,
  onSaveDealers,
  onToast,
}: {
  state: AppState
  v: AppState
  sum: any[]
  q: string
  role: Role
  dealerId: string
  setDealerId: (id: string) => void
  go: (tab: string, id?: string) => void
  onSaveDealers: (dealers: Dealer[], action: string, target: string) => void
  onToast: (msg: string) => void
}) {
  const canEdit = role === 'Data Administrator' || role === 'Sales Head' || role === 'Accounts Team'
  const [status, setStatus] = useState('All')
  const [sort, setSort] = useState('overdue')
  const [page, setPage] = useState(0)
  const [rep, setRep] = useState('All')
  const [showArchived, setShowArchived] = useState(false)
  const [editing, setEditing] = useState<Dealer | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [err, setErr] = useState('')

  const activeReps = Array.from(
    new Set([
      ...state.employees.filter((e) => e.role === 'Sales Rep' && e.status === 'Active').map((e) => e.name),
      ...REPS,
    ])
  )

  const list = sum
    .filter(
      (x) =>
        (showArchived || x.d.status !== 'Archived') &&
        (status === 'All' || x.status === status) &&
        (rep === 'All' || x.d.rep === rep) &&
        (!q || (x.d.name + x.d.id + (x.d.district ?? '')).toLowerCase().includes(q.toLowerCase()))
    )
    .sort((a, b) => (sort === 'name' ? a.d.name.localeCompare(b.d.name) : b[sort] - a[sort]))

  const pages = Math.max(1, Math.ceil(list.length / 12))
  const cur = Math.min(page, pages - 1)
  const sel = sum.find((x) => x.d.id === dealerId)
  const inv = sel ? state.invoices.filter((i) => i.dealerId === sel.d.id).map((i) => invoiceRow(state, i)) : []

  const startNew = () => {
    setErr('')
    setIsNew(true)
    setEditing({
      id: '',
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      district: REGIONS[0],
      region: REGIONS[0],
      gstin: '',
      creditLimit: 500000,
      terms: 30,
      rep: activeReps[0] ?? '',
      status: 'Active',
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const res = upsertDealer(state.dealers, editing, !isNew)
    if ('error' in res) {
      setErr(res.error)
      return
    }
    onSaveDealers(res.dealers, isNew ? 'Added dealer' : 'Updated dealer', `${editing.id} (${editing.name})`)
    onToast(isNew ? 'Dealer added.' : 'Dealer updated.')
    setEditing(null)
  }

  const handleArchive = (d: Dealer) => {
    const nextStatus = d.status === 'Archived' ? 'Active' : 'Archived'
    const next = state.dealers.map((x) => (x.id === d.id ? { ...x, status: nextStatus as Dealer['status'] } : x))
    onSaveDealers(next, nextStatus === 'Archived' ? 'Archived dealer' : 'Restored dealer', `${d.id} (${d.name})`)
    onToast(`Dealer ${nextStatus === 'Archived' ? 'archived' : 'restored'}.`)
  }

  const handleDelete = (d: Dealer) => {
    const res = deleteDealerSafely(state, d.id)
    if ('error' in res) {
      onToast(res.error)
      return
    }
    if (!confirm(`Permanently delete dealer ${d.name} (${d.id})?`)) return
    onSaveDealers(res.dealers, 'Deleted dealer', `${d.id} (${d.name})`)
    if (dealerId === d.id) setDealerId('')
    onToast('Dealer deleted.')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 text-sm">
          <select
            aria-label="Payment status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(0)
            }}
            className={inp}
          >
            {['All', 'Overdue', 'Due today', 'Not due', 'Paid'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Representative"
            value={rep}
            onChange={(e) => {
              setRep(e.target.value)
              setPage(0)
            }}
            className={inp}
          >
            <option>All</option>
            {activeReps.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className={inp}>
            <option value="overdue">Sort: overdue</option>
            <option value="out">Sort: outstanding</option>
            <option value="name">Sort: name</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs text-slate-600">
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
            Show archived
          </label>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500">
            {list.length} dealers{q && ` matching “${q}”`}
          </span>
          <button
            onClick={() =>
              exportRecords(
                list.map((x) => ({
                  ID: x.d.id,
                  Name: x.d.name,
                  Region: x.d.region,
                  Rep: x.d.rep,
                  Terms: x.d.terms,
                  Outstanding: x.out,
                  Overdue: x.overdue,
                  Status: x.status,
                })),
                'duebridge-dealers',
                'xlsx'
              )
            }
            className={btnSecondary + ' gap-1.5 text-xs'}
          >
            <Download size={14} /> Export
          </button>
          {canEdit && (
            <button onClick={startNew} className={btnPrimary + ' h-9 gap-1.5 px-3.5 text-sm'}>
              <Plus size={15} /> Add Dealer
            </button>
          )}
        </div>
      </div>

      {editing && (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border-2 border-[#0F766E]/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">{isNew ? 'Add New Dealer' : `Edit ${editing.id}`}</h3>
            <button type="button" onClick={() => setEditing(null)} className={btnSecondary}>
              Cancel
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Dealer ID *">
              <input
                required
                disabled={!isNew}
                value={editing.id}
                onChange={(e) => setEditing({ ...editing, id: e.target.value })}
                placeholder="e.g. D301"
                className={inp + ' w-full disabled:bg-slate-100'}
              />
            </Field>
            <Field label="Business Name *">
              <input
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Contact Person">
              <input
                value={editing.contactPerson ?? ''}
                onChange={(e) => setEditing({ ...editing, contactPerson: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Phone Number">
              <input
                value={editing.phone ?? ''}
                onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Email Address">
              <input
                type="email"
                value={editing.email ?? ''}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Region *">
              <select
                value={editing.region}
                onChange={(e) => setEditing({ ...editing, region: e.target.value, district: e.target.value })}
                className={inp + ' w-full'}
              >
                {REGIONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Field label="District">
              <input
                value={editing.district ?? ''}
                onChange={(e) => setEditing({ ...editing, district: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="GSTIN (optional)">
              <input
                value={editing.gstin ?? ''}
                onChange={(e) => setEditing({ ...editing, gstin: e.target.value.toUpperCase() })}
                placeholder="33AABCS1234A1Z5"
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Credit Limit (₹)">
              <input
                type="number"
                min="0"
                value={editing.creditLimit ?? 0}
                onChange={(e) => setEditing({ ...editing, creditLimit: Number(e.target.value) })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Credit Period *">
              <select
                value={editing.terms}
                onChange={(e) => setEditing({ ...editing, terms: Number(e.target.value) })}
                className={inp + ' w-full'}
              >
                <option value={30}>30 days</option>
                <option value={45}>45 days</option>
                <option value={60}>60 days</option>
              </select>
            </Field>
            <Field label="Assigned Sales Rep *">
              <select
                required
                value={editing.rep}
                onChange={(e) => setEditing({ ...editing, rep: e.target.value })}
                className={inp + ' w-full'}
              >
                <option value="">Select rep</option>
                {activeReps.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Field label="Business Address">
              <input
                value={editing.address ?? ''}
                onChange={(e) => setEditing({ ...editing, address: e.target.value })}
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
              {isNew ? 'Create Dealer' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {list.length ? (
        <Wrap>
          <thead className="border-b border-slate-200 bg-slate-50/80">
            <tr>
              <Th>ID</Th>
              <Th>Dealer</Th>
              <Th>District</Th>
              <Th>Rep</Th>
              <Th right>Terms</Th>
              <Th right>Outstanding</Th>
              <Th right>Overdue</Th>
              <Th>Status</Th>
              {canEdit && <Th right>Actions</Th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.slice(cur * 12, cur * 12 + 12).map((x) => (
              <tr
                key={x.d.id}
                onClick={() => setDealerId(x.d.id)}
                className="cursor-pointer transition-colors hover:bg-teal-50/60"
              >
                <td className="px-3.5 py-2.5 align-middle font-mono text-xs text-slate-500">{x.d.id}</td>
                <td className="px-3.5 py-2.5 align-middle">
                  <button className="font-medium text-[#0F766E] underline-offset-2 hover:underline">{x.d.name}</button>
                  {x.d.status === 'Archived' && <span className="ml-2 text-xs text-slate-400">(Archived)</span>}
                </td>
                <td className="px-3.5 py-2.5 align-middle text-slate-600">{x.d.region}</td>
                <td className="px-3.5 py-2.5 align-middle text-slate-600">{x.d.rep}</td>
                <td className="px-3.5 py-2.5 text-right align-middle tabular-nums text-slate-600">{x.d.terms} days</td>
                <td className="px-3.5 py-2.5 text-right align-middle tabular-nums text-slate-700">{inr(x.out)}</td>
                <td className="px-3.5 py-2.5 text-right align-middle font-medium tabular-nums text-rose-700">
                  {inr(x.overdue)}
                </td>
                <td className="px-3.5 py-2.5 align-middle">
                  <Badge t={x.status} c={ST[x.status]} />
                </td>
                {canEdit && (
                  <td className="px-3.5 py-2.5 text-right align-middle" onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center gap-1">
                      <button
                        title="Edit dealer"
                        onClick={() => {
                          setIsNew(false)
                          setErr('')
                          setEditing(x.d)
                        }}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F766E]"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        title={x.d.status === 'Archived' ? 'Restore dealer' : 'Archive dealer'}
                        onClick={() => handleArchive(x.d)}
                        className="rounded p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                      >
                        <Archive size={14} />
                      </button>
                      <button
                        title="Delete dealer (only if no invoices/history)"
                        onClick={() => handleDelete(x.d)}
                        className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Wrap>
      ) : (
        <Empty
          t="No dealers match these filters."
          action={
            canEdit && v.dealers.length === 0 ? (
              <button onClick={startNew} className={btnPrimary}>
                Add First Dealer
              </button>
            ) : undefined
          }
        />
      )}

      <div className="flex items-center justify-between text-sm text-slate-600">
        <div className="flex items-center gap-2">
          <button disabled={cur === 0} onClick={() => setPage(cur - 1)} className={btnSecondary}>
            Previous
          </button>
          <button disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} className={btnSecondary}>
            Next
          </button>
        </div>
        <span>
          Page {cur + 1} of {pages}
        </span>
      </div>

      {sel && (
        <section className="rounded-xl border-2 border-[#0F766E]/80 bg-white p-5 text-sm shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {sel.d.name} <span className="font-mono text-xs font-normal text-slate-500">({sel.d.id})</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {sel.d.region} · {sel.d.rep} · {sel.d.terms}-day credit
                {sel.d.gstin ? ` · GSTIN ${sel.d.gstin}` : ''} · Last contact {sel.last ?? 'none'} · Next follow-up{' '}
                {sel.next ?? 'none'}
              </p>
            </div>
            <button onClick={() => setDealerId('')} className={btnSecondary}>
              Close
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
            <Lv l={sel.level} />
            <span className="font-semibold text-slate-700">Next action:</span>
            <span className="text-slate-600">
              {sel.level === 'Low' ? 'No action needed yet.' : 'Contact dealer: ' + sel.why.join('; ')}
            </span>
          </div>
          <h3 className="mt-4 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Invoices and payments
          </h3>
          {inv.length ? (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200/80">
              {inv.map((r) => (
                <li key={r.inv.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-slate-800">{r.inv.id}</span>{' '}
                    <span className="text-slate-500">· due {r.inv.due}</span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums text-xs">
                    <span className="text-slate-600">Amt {inr(r.inv.amount)}</span>
                    <span className="text-slate-600">Paid {inr(r.paid)}</span>
                    <span className="font-semibold text-slate-900">Bal {inr(r.out)}</span>
                    <Badge t={r.status} c={ST[r.status]} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">No invoices recorded for this dealer yet.</p>
          )}
          <h3 className="mt-4 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Follow-ups and promises
          </h3>
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200/80">
            {state.followups
              .filter((f) => f.dealerId === sel.d.id)
              .map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs text-slate-700">
                  <span>
                    {f.done ? `${f.contactDate} · ${f.outcome} (${f.method})` : `Scheduled ${f.scheduledFor}`}
                    {f.promisedDate &&
                      ` · promise ${f.promisedAmount ? inr(f.promisedAmount) : ''} by ${f.promisedDate} on ${f.invoiceId}`}
                  </span>
                  {missedPromises(state).includes(f) && <Badge t="Missed promise" c={LV.High} />}
                </li>
              ))}
          </ul>
          <button onClick={() => go('Follow-ups', sel.d.id)} className={btnPrimary + ' mt-4 px-4 py-2 text-sm'}>
            Log follow-up
          </button>
        </section>
      )}
    </div>
  )
}
