import React, { useEffect, useMemo, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import {
  LayoutDashboard,
  Users,
  PhoneCall,
  IndianRupee,
  FileText,
  UserCog,
  Upload,
  Settings,
  Compass,
  HelpCircle,
  Search,
  PanelLeft,
  RotateCcw,
} from 'lucide-react'
import type { AppState, Dealer, Employee, Invoice, Role } from './types'
import { REGIONS, REPS } from './data/seed'
import {
  REPORT_DATE as TODAY,
  OUTCOMES,
  METHODS,
  PAYMENT_METHODS,
  inr,
  invoiceRow,
  ageing,
  BUCKETS,
  summaries,
  scope,
  logFollowup,
  missedPromises,
  recordPaymentFull,
  reversePaymentRecord,
} from './utils/credit'
import { appendActivity, loadAppState, saveAppState, seedFullState } from './utils/storage'
import { Badge, Empty, LV, Lv, ST, Th, Wrap, btnPrimary, btnSecondary, inp } from './components/ui'
import { UsersPage } from './components/UsersPage'
import { DealersPage } from './components/DealersPage'
import { InvoicesPage } from './components/InvoicesPage'
import { ImportPage } from './components/ImportPage'
import { DataManagementPage } from './components/DataManagementPage'
import { SetupWizard } from './components/SetupWizard'
import { HelpPage } from './components/HelpPage'

const NAV = [
  ['Overview', LayoutDashboard],
  ['Dealers', Users],
  ['Invoices', FileText],
  ['Follow-ups', PhoneCall],
  ['Payments', IndianRupee],
  ['Users', UserCog],
  ['Import Data', Upload],
  ['Data Management', Settings],
  ['Setup', Compass],
  ['Help', HelpCircle],
] as const

export default function App() {
  const [s, setS] = useState<AppState>(loadAppState)
  const [tab, setTab] = useState('Overview')
  const [role, setRole] = useState<Role>('Data Administrator')
  const [region, setRegion] = useState('All')
  const [q, setQ] = useState('')
  const [toast, setToast] = useState('')
  const [wide, setWide] = useState(true)
  const [dealerId, setDealerId] = useState('')

  useEffect(() => {
    if (!saveAppState(s)) {
      setToast('Browser storage unavailable: changes will not persist.')
    }
  }, [s])

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(''), 3500)
      return () => clearTimeout(t)
    }
  }, [toast])

  const activeRepName =
    role === 'Sales Rep'
      ? s.employees.find((e) => e.role === 'Sales Rep' && e.status === 'Active')?.name ?? REPS[0]
      : null

  const v = useMemo<AppState>(() => {
    const scoped = scope(s, region, activeRepName)
    return { ...s, ...scoped }
  }, [s, region, activeRepName])

  const reportDate = s.company.reportingDate || TODAY
  const rows = useMemo(() => v.invoices.map((i) => invoiceRow(v, i, reportDate)), [v, reportDate])
  const sum = useMemo(() => summaries(v, reportDate), [v, reportDate])
  const dname = (id: string) => s.dealers.find((d) => d.id === id)?.name ?? id
  const go = (t: string, id = '') => {
    setTab(t)
    setDealerId(id)
  }

  useEffect(() => {
    if (role !== 'Data Administrator' && tab === 'Data Management') {
      setTab('Overview')
    }
  }, [role, tab])

  const visibleNav = NAV.filter(([n]) => n !== 'Data Management' || role === 'Data Administrator')

  const updateWithLog = (next: AppState, action: string, target: string) => {
    setS({
      ...next,
      activities: appendActivity(next, role, role, action, target),
    })
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F7F4]">
      <aside
        className={`${
          wide ? 'w-56' : 'w-16'
        } flex h-screen shrink-0 flex-col bg-gradient-to-b from-[#0F172A] via-[#1E1B4B] to-[#312E81] text-white shadow-xl transition-all duration-200`}
      >
        <div className={`flex h-14 shrink-0 items-center border-b border-amber-400/20 px-3 ${wide ? 'justify-between' : 'justify-center'}`}>
          {wide && (
            <div>
              <b className="text-lg tracking-tight text-amber-50">DueBridge</b>
              <div className="text-[10px] leading-tight text-amber-300/90">Dealer Credit & Collections</div>
            </div>
          )}
          <button
            aria-label="Toggle sidebar"
            onClick={() => setWide(!wide)}
            className="rounded-lg p-1.5 text-amber-200/80 transition-colors hover:bg-white/10 hover:text-amber-100"
          >
            <PanelLeft size={18} />
          </button>
        </div>
        <nav className="mt-3 flex-1 space-y-1 overflow-y-auto px-2 pb-4">
          {visibleNav.map(([n, I]) => (
            <button
              key={n}
              onClick={() => go(n)}
              aria-current={tab === n ? 'page' : undefined}
              title={n}
              className={`flex w-full items-center rounded-lg py-2 text-sm transition-colors ${
                wide ? 'gap-3 px-3' : 'justify-center px-2'
              } ${
                tab === n
                  ? 'bg-amber-400/15 font-semibold text-amber-100 shadow-2xs ring-1 ring-amber-400/40'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <I size={17} className={`shrink-0 ${tab === n ? 'text-amber-300' : ''}`} />
              {wide && <span>{n}</span>}
            </button>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto">
        <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-stone-200/90 bg-white/95 px-5 py-3 backdrop-blur-xs">
          <div className="mr-auto">
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">{tab}</h1>
            <p className="text-xs text-slate-500">
              {s.company.name ? `${s.company.name} · ` : ''}Reporting date {reportDate} ·{' '}
              <span className="font-medium text-amber-700">
                {s.isDemo ? 'Demo data (fictional)' : 'Company workspace (LocalStorage)'}
              </span>
            </p>
          </div>
          <label className="relative flex items-center">
            <span className="sr-only">Search dealers</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                if (q === '' && tab === 'Overview') setTab('Dealers')
              }}
              placeholder="Dealer name or ID"
              className={inp + ' w-48 pl-9'}
            />
          </label>
          <label className="flex items-center">
            <span className="sr-only">Region</span>
            <select value={region} onChange={(e) => setRegion(e.target.value)} className={inp}>
              <option>All</option>
              {REGIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label
            className="flex items-center gap-2 text-xs font-medium text-slate-500"
            title="Simulated role switcher for prototype demonstration (not production authentication)"
          >
            <span>Role (simulated)</span>
            <select value={role} onChange={(e) => setRole(e.target.value as Role)} className={inp}>
              <option value="Data Administrator">Data Administrator</option>
              <option value="Sales Head">Sales Head</option>
              <option value="Sales Rep">Sales Rep</option>
              <option value="Accounts Team">Accounts Team</option>
            </select>
          </label>
          {role === 'Data Administrator' && (
            <button
              title="Restore sample demo data"
              aria-label="Restore sample demo data"
              className={btnSecondary + ' px-2.5'}
              onClick={() => {
                if (confirm('Restore the sample demonstration dataset? Current workspace data will be replaced.')) {
                  updateWithLog(seedFullState(), 'Restored demo dataset', '300 dealers')
                  setToast('Sample demo data restored.')
                }
              }}
            >
              <RotateCcw size={15} />
            </button>
          )}
        </header>

        {role === 'Sales Rep' && (
          <p className="border-b border-teal-200/70 bg-teal-50/90 px-5 py-2 text-xs font-medium text-teal-800">
            Viewing as {activeRepName} (simulated Sales Rep role): only assigned dealers are shown.
          </p>
        )}

        <div className="mx-auto max-w-[1440px] space-y-5 p-5">
          {tab === 'Overview' && <Overview v={v} rows={rows} sum={sum} dname={dname} go={go} reportDate={reportDate} />}
          {tab === 'Dealers' && (
            <DealersPage
              state={s}
              v={v}
              sum={sum}
              q={q}
              role={role}
              dealerId={dealerId}
              setDealerId={setDealerId}
              go={go}
              onSaveDealers={(dealers: Dealer[], action: string, target: string) =>
                updateWithLog({ ...s, dealers, isDemo: false }, action, target)
              }
              onToast={setToast}
            />
          )}
          {tab === 'Invoices' && (
            <InvoicesPage
              state={s}
              v={v}
              role={role}
              q={q}
              onSaveInvoices={(invoices: Invoice[], action: string, target: string) =>
                updateWithLog({ ...s, invoices, isDemo: false }, action, target)
              }
              onToast={setToast}
            />
          )}
          {tab === 'Follow-ups' && (
            <Followups
              s={s}
              v={v}
              dname={dname}
              dealerId={dealerId}
              reportDate={reportDate}
              onSave={(r: any) => {
                if ('error' in r) return r.error
                updateWithLog({ ...s, ...r.state, isDemo: false }, 'Logged follow-up', dname(dealerId || r.state.followups.at(-1)?.dealerId))
                setToast('Follow-up saved.')
                return ''
              }}
            />
          )}
          {tab === 'Payments' && (
            <Payments
              s={s}
              rows={rows}
              dname={dname}
              q={q}
              role={role}
              reportDate={reportDate}
              onPay={(p: { invoiceId: string; amount: number; date: string; method: string; reference?: string; remarks?: string }) => {
                const res = recordPaymentFull(s, p, reportDate)
                if ('error' in res) return res.error
                updateWithLog({ ...s, payments: res.payments, isDemo: false }, 'Recorded payment', `${p.invoiceId} (${inr(p.amount)})`)
                setToast('Payment recorded.')
                return ''
              }}
              onReverse={(paymentId: string, reason: string) => {
                const res = reversePaymentRecord(s.payments, paymentId, reason)
                if ('error' in res) return res.error
                updateWithLog({ ...s, payments: res.payments, isDemo: false }, 'Reversed payment', paymentId)
                setToast('Payment reversed.')
                return ''
              }}
            />
          )}
          {tab === 'Users' && (
            <UsersPage
              state={s}
              role={role}
              onSaveEmployees={(employees: Employee[], action: string, target: string) =>
                updateWithLog({ ...s, employees, isDemo: false }, action, target)
              }
              onToast={setToast}
            />
          )}
          {tab === 'Import Data' && (
            <ImportPage
              state={s}
              role={role}
              onApplyImport={(nextState, action, target) => updateWithLog({ ...nextState, isDemo: false }, action, target)}
              onToast={setToast}
            />
          )}
          {tab === 'Data Management' && (
            <DataManagementPage
              state={s}
              role={role}
              onReplaceState={(next, action, target) => updateWithLog(next, action, target)}
              onToast={setToast}
            />
          )}
          {tab === 'Setup' && (
            <SetupWizard
              state={s}
              onUpdateCompany={(company) => {
                updateWithLog({ ...s, company, isDemo: false }, 'Updated company setup', company.name)
                setToast('Company details saved.')
              }}
              onLoadDemo={() => {
                updateWithLog(seedFullState(), 'Loaded sample demo data', '300 dealers')
                setToast('Sample demo data loaded.')
              }}
              onNavigate={(t) => go(t)}
            />
          )}
          {tab === 'Help' && <HelpPage />}
        </div>

        {toast && (
          <div role="status" className="fixed bottom-4 right-4 z-50 rounded-lg bg-[#1E1B4B] px-4 py-2.5 text-sm font-medium text-amber-50 shadow-lg ring-1 ring-amber-400/30">
            {toast}
          </div>
        )}
      </main>
    </div>
  )
}

function Kpi({ l, v, sub, tone }: { l: string; v: string; sub: string; tone?: string }) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs transition-shadow hover:shadow-sm">
      <p className="text-xs font-medium text-slate-500">{l}</p>
      <p className={`mt-1.5 text-2xl font-bold tracking-tight tabular-nums ${tone ?? 'text-slate-900'}`}>{v}</p>
      <p className="mt-1 text-xs text-slate-500">{sub}</p>
    </div>
  )
}

function Overview({ v, rows, sum, dname, go, reportDate }: any) {
  const [sort, setSort] = useState<'overdue' | 'maxLate' | 'next'>('overdue')
  const out = rows.reduce((a: number, r: any) => a + r.out, 0)
  const od = rows.reduce((a: number, r: any) => a + r.overdue, 0)
  const month = reportDate.slice(0, 7)
  const coll = v.payments
    .filter((p: any) => !p.reversed && p.date.startsWith(month))
    .reduce((a: number, p: any) => a + p.amount, 0)
  const pend = v.followups.filter((f: any) => !f.done)
  const today = pend.filter((f: any) => f.scheduledFor === reportDate).length
  const missed = pend.filter((f: any) => f.scheduledFor < reportDate).length
  const ag = ageing(rows)
  const agData = BUCKETS.map((b) => ({ b, amount: ag[b] }))
  const regs = REGIONS.map((r) => {
    const sc = scope(v, r, null)
    return {
      r,
      Collected: sc.payments.filter((p) => !p.reversed && p.date.startsWith(month)).reduce((a, p) => a + p.amount, 0),
      Overdue: sc.invoices.reduce((a, i) => a + invoiceRow(sc, i, reportDate).overdue, 0),
    }
  }).filter((x) => x.Collected || x.Overdue)

  const queue = sum
    .filter((x: any) => x.overdue > 0 || x.level !== 'Low')
    .sort((a: any, b: any) => (sort === 'next' ? (a.next ?? '9').localeCompare(b.next ?? '9') : b[sort] - a[sort]))
    .slice(0, 12)

  const recent = [
    ...v.payments
      .filter((p: any) => !p.reversed)
      .map((p: any) => ({ d: p.date, t: `Payment ${inr(p.amount)} on ${p.invoiceId}` })),
    ...v.followups
      .filter((f: any) => f.done)
      .map((f: any) => ({
        d: f.contactDate,
        t: `${f.outcome} · ${dname(f.dealerId)}${f.promisedDate ? ` (promise ${f.promisedDate})` : ''}`,
      })),
  ]
    .sort((a, b) => b.d.localeCompare(a.d))
    .slice(0, 7)

  const expected = missedPromises(v, reportDate).length

  if (v.dealers.length === 0) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi l="Total outstanding" v={inr(0)} sub="0 dealers in view" />
          <Kpi l="Total overdue" v={inr(0)} sub="0% of outstanding" />
          <Kpi l="Collected this month" v={inr(0)} sub={`Payments dated ${month}`} />
          <Kpi l="Follow-ups pending today" v="0" sub="0 missed · 0 missed promises" />
        </div>
        <Empty
          t="Your workspace is currently empty. Use the First-Time Setup Wizard or Import Data to add your company, employees, dealers, and invoices."
          action={
            <button onClick={() => go('Setup')} className={btnPrimary + ' h-9 px-4 text-sm'}>
              Open Setup Wizard
            </button>
          }
        />
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi l="Total outstanding" v={inr(out)} sub={`${v.dealers.length} dealers in view`} />
        <Kpi l="Total overdue" v={inr(od)} sub={`${out ? Math.round((od / out) * 100) : 0}% of outstanding`} tone="text-rose-700" />
        <Kpi l="Collected this month" v={inr(coll)} sub={`Payments dated ${month}`} tone="text-emerald-700" />
        <Kpi l="Follow-ups pending today" v={String(today)} sub={`${missed} missed · ${expected} missed promises`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Outstanding by ageing</h2>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={agData} layout="vertical" margin={{ left: 16, right: 12 }}>
                <XAxis type="number" tickFormatter={(n) => '₹' + (n / 100000).toFixed(0) + 'L'} fontSize={11} stroke="#94a3b8" />
                <YAxis type="category" dataKey="b" width={82} fontSize={11} stroke="#64748b" />
                <Tooltip formatter={(n: any) => inr(n)} contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="amount" name="Outstanding" radius={[0, 4, 4, 0]}>
                  {agData.map((_, i) => (
                    <Cell key={i} fill={['#312E81', '#D97706', '#EA580C', '#DC2626'][i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Regions: collected this month vs overdue</h2>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={regs} margin={{ left: 4, right: 8 }}>
                <XAxis dataKey="r" fontSize={10} stroke="#64748b" />
                <YAxis tickFormatter={(n) => '₹' + (n / 100000).toFixed(0) + 'L'} fontSize={11} width={48} stroke="#94a3b8" />
                <Tooltip formatter={(n: any) => inr(n)} contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="Collected" fill="#312E81" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Overdue" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">Priority follow-up queue</h2>
          <span className="text-xs text-slate-500">Top 12 · sort with the column headers</span>
        </div>
        {queue.length ? (
          <Wrap>
            <thead className="border-b border-slate-200 bg-slate-50/80">
              <tr>
                <Th>Dealer</Th>
                <Th>Region</Th>
                <Th right>Outstanding</Th>
                <Th right on={() => setSort('overdue')}>
                  Overdue
                </Th>
                <Th right on={() => setSort('maxLate')}>
                  Days late
                </Th>
                <Th>Rep</Th>
                <Th on={() => setSort('next')}>Next follow-up</Th>
                <Th>Priority and reason</Th>
                <Th right>Action</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {queue.map((x: any) => (
                <tr key={x.d.id} className="transition-colors hover:bg-slate-50/80">
                  <td className="px-3.5 py-2.5 align-middle font-medium text-slate-900">{x.d.name}</td>
                  <td className="px-3.5 py-2.5 align-middle text-slate-600">{x.d.region}</td>
                  <td className="px-3.5 py-2.5 text-right align-middle tabular-nums text-slate-700">{inr(x.out)}</td>
                  <td className="px-3.5 py-2.5 text-right align-middle font-medium tabular-nums text-rose-700">{inr(x.overdue)}</td>
                  <td className="px-3.5 py-2.5 text-right align-middle tabular-nums text-slate-600">{x.maxLate}</td>
                  <td className="px-3.5 py-2.5 align-middle text-slate-600">{x.d.rep}</td>
                  <td className="px-3.5 py-2.5 align-middle whitespace-nowrap text-slate-600">{x.next ?? 'None set'}</td>
                  <td className="px-3.5 py-2.5 align-middle">
                    <Lv l={x.level} />
                    <div className="mt-1 text-xs text-slate-500">{x.why.join('; ')}</div>
                  </td>
                  <td className="px-3.5 py-2.5 text-right align-middle">
                    <button onClick={() => go('Follow-ups', x.d.id)} className={btnPrimary + ' whitespace-nowrap'}>
                      Log follow-up
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Wrap>
        ) : (
          <Empty t="No dealers need attention in this view." />
        )}
      </section>
      <section>
        <h2 className="mb-2.5 text-sm font-semibold text-slate-800">Recent activity</h2>
        {recent.length ? (
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200/90 bg-white text-sm shadow-xs">
            {recent.map((r, i) => (
              <li key={i} className="flex items-center gap-4 px-4 py-2.5">
                <span className="w-24 shrink-0 text-xs font-medium tabular-nums text-slate-500">{r.d}</span>
                <span className="text-slate-700">{r.t}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty t="No recent payments or follow-ups recorded." />
        )}
      </section>
    </>
  )
}

function Followups({ s, v, dname, dealerId, reportDate, onSave }: any) {
  const [view, setView] = useState('Today')
  const [err, setErr] = useState('')
  const blank = {
    dealerId,
    contactDate: reportDate,
    method: METHODS[0],
    outcome: OUTCOMES[0],
    notes: '',
    promisedDate: '',
    promisedAmount: '',
    invoiceId: '',
    nextDate: '',
  }
  const [f, setF] = useState(blank)
  useEffect(() => setF((x) => ({ ...x, dealerId })), [dealerId])
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  const open = s.invoices.filter((i: any) => i.dealerId === f.dealerId && invoiceRow(s, i, reportDate).out > 0)
  const all = v.followups
  const pend = all.filter((x: any) => !x.done)
  const views: Record<string, any[]> = {
    Today: pend.filter((x: any) => x.scheduledFor === reportDate),
    Missed: pend.filter((x: any) => x.scheduledFor < reportDate),
    Upcoming: pend.filter((x: any) => x.scheduledFor > reportDate),
    Completed: all.filter((x: any) => x.done),
  }
  const list = [...views[view]]
    .sort((a, b) => (view === 'Completed' ? b.contactDate.localeCompare(a.contactDate) : a.scheduledFor.localeCompare(b.scheduledFor)))
    .slice(0, 25)
  const sm = summaries(v, reportDate)
  const info = (id: string) => sm.find((x) => x.d.id === id)
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = logFollowup(
      s,
      {
        ...f,
        promisedAmount: f.promisedAmount ? Number(f.promisedAmount) : undefined,
        promisedDate: f.promisedDate || undefined,
        invoiceId: f.invoiceId || undefined,
        nextDate: f.nextDate || undefined,
      },
      reportDate
    )
    const m = onSave(r)
    setErr(m)
    if (!m) setF({ ...blank, dealerId: '' })
  }
  const L = ({ t, c }: { t: string; c: any }) => (
    <label className="block text-xs font-medium text-slate-600">
      {t}
      <div className="mt-1 text-sm text-slate-900">{c}</div>
    </label>
  )
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[360px_1fr]">
      <form onSubmit={submit} className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-900">Log a follow-up</h2>
        <p className="text-xs text-slate-500">Record a contact made outside DueBridge. Nothing is sent from here.</p>
        <L
          t="Dealer *"
          c={
            <select required value={f.dealerId} onChange={set('dealerId')} className={inp + ' w-full'}>
              <option value="">Select dealer</option>
              {v.dealers.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.id} · {d.name}
                </option>
              ))}
            </select>
          }
        />
        <div className="grid grid-cols-2 gap-2.5">
          <L t="Contact date *" c={<input type="date" required max={reportDate} value={f.contactDate} onChange={set('contactDate')} className={inp + ' w-full'} />} />
          <L
            t="Method *"
            c={
              <select value={f.method} onChange={set('method')} className={inp + ' w-full'}>
                {METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            }
          />
        </div>
        <L
          t="Outcome *"
          c={
            <select value={f.outcome} onChange={set('outcome')} className={inp + ' w-full'}>
              {OUTCOMES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          }
        />
        {f.outcome.includes('promised') && (
          <div className="space-y-2.5 rounded-lg border border-teal-200/80 bg-teal-50/70 p-3">
            <L
              t="Linked invoice *"
              c={
                <select value={f.invoiceId} onChange={set('invoiceId')} className={inp + ' w-full'}>
                  <option value="">Select invoice</option>
                  {open.map((i: any) => (
                    <option key={i.id} value={i.id}>
                      {i.id} · {inr(invoiceRow(s, i, reportDate).out)} due
                    </option>
                  ))}
                </select>
              }
            />
            <div className="grid grid-cols-2 gap-2.5">
              <L t="Promised date *" c={<input type="date" value={f.promisedDate} onChange={set('promisedDate')} className={inp + ' w-full'} />} />
              <L t="Promised amount (₹)" c={<input type="number" min="1" value={f.promisedAmount} onChange={set('promisedAmount')} className={inp + ' w-full'} />} />
            </div>
          </div>
        )}
        {f.outcome !== 'Payment received' && (
          <L t="Next follow-up date *" c={<input type="date" value={f.nextDate} onChange={set('nextDate')} className={inp + ' w-full'} />} />
        )}
        <L
          t="Notes"
          c={
            <textarea
              rows={2}
              value={f.notes}
              onChange={set('notes')}
              className="w-full rounded-lg border border-slate-300/90 bg-white px-3 py-2 text-sm text-slate-800 shadow-2xs focus:border-[#0F766E] focus:outline-none"
            />
          }
        />
        {err && (
          <p role="alert" className="text-xs font-medium text-rose-700">
            {err}
          </p>
        )}
        <button className={btnPrimary + ' h-9 w-full text-sm'}>Save follow-up</button>
      </form>
      <div className="space-y-3">
        <div role="tablist" className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200/90 bg-white p-1 text-sm shadow-2xs">
          {Object.keys(views).map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={view === k}
              onClick={() => setView(k)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                view === k ? 'bg-[#123D39] text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {k} ({views[k].length})
            </button>
          ))}
        </div>
        {list.length ? (
          <Wrap>
            <thead className="border-b border-slate-200 bg-slate-50/80">
              <tr>
                <Th>Dealer</Th>
                <Th>{view === 'Completed' ? 'Contacted' : 'Scheduled'}</Th>
                <Th>{view === 'Completed' ? 'Outcome' : 'Outstanding · overdue'}</Th>
                <Th>{view === 'Completed' ? 'Promise' : 'Priority'}</Th>
                <Th right>Action</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((x: any) => {
                const i = info(x.dealerId)
                return (
                  <tr key={x.id} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-3.5 py-2.5 align-middle font-medium text-slate-900">{dname(x.dealerId)}</td>
                    <td className="px-3.5 py-2.5 align-middle whitespace-nowrap tabular-nums text-slate-600">
                      {view === 'Completed' ? x.contactDate : x.scheduledFor}
                    </td>
                    <td className="px-3.5 py-2.5 align-middle text-slate-700">
                      {view === 'Completed'
                        ? x.outcome
                        : i && `${inr(i.out)} · ${inr(i.overdue)} (last contact ${i.last ?? 'none'})`}
                    </td>
                    <td className="px-3.5 py-2.5 align-middle">
                      {view === 'Completed' ? (
                        x.promisedDate ? (
                          `${x.promisedDate} on ${x.invoiceId}`
                        ) : (
                          'None'
                        )
                      ) : (
                        i && (
                          <>
                            <Lv l={i.level} />
                            <div className="mt-1 text-xs text-slate-500">{i.why[0]}</div>
                          </>
                        )
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-right align-middle">
                      {view !== 'Completed' && (
                        <button onClick={() => setF({ ...blank, dealerId: x.dealerId })} className={btnPrimary + ' whitespace-nowrap'}>
                          Log outcome
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </Wrap>
        ) : (
          <Empty t={`No ${view.toLowerCase()} follow-ups in this view.`} />
        )}
      </div>
    </div>
  )
}

function Payments({ s, rows, dname, q, role, reportDate, onPay, onReverse }: any) {
  const canRecord = role === 'Accounts Team' || role === 'Data Administrator'
  const [st, setSt] = useState('Open')
  const [sel, setSel] = useState('')
  const [amt, setAmt] = useState('')
  const [date, setDate] = useState(reportDate)
  const [method, setMethod] = useState(PAYMENT_METHODS[0])
  const [reference, setReference] = useState('')
  const [remarks, setRemarks] = useState('')
  const [err, setErr] = useState('')

  const list = rows
    .filter(
      (r: any) =>
        (st === 'All' || (st === 'Open' ? r.out > 0 : r.status === st)) &&
        (!q || (r.inv.id + dname(r.inv.dealerId)).toLowerCase().includes(q.toLowerCase()))
    )
    .sort((a: any, b: any) => b.overdue - a.overdue)
    .slice(0, 30)

  const row = rows.find((r: any) => r.inv.id === sel)

  return (
    <>
      <p className="rounded-lg border border-amber-200/80 bg-amber-50/90 px-4 py-2.5 text-xs font-medium text-amber-800">
        Payments recorded here are simulated demonstration transactions. No money moves.
        {!canRecord && ' (Recording payments is restricted to Accounts Team or Data Administrator.)'}
      </p>
      <div className="flex items-center justify-between gap-3">
        <select aria-label="Status filter" value={st} onChange={(e) => setSt(e.target.value)} className={inp}>
          {['Open', 'All', 'Overdue', 'Due today', 'Partially paid', 'Not due', 'Paid'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <span className="text-xs text-slate-500">Showing up to 30 invoices, most overdue first.</span>
      </div>
      {row && canRecord && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const m = onPay({ invoiceId: sel, amount: Number(amt), date, method, reference, remarks })
            setErr(m)
            if (!m) {
              setSel('')
              setAmt('')
              setReference('')
              setRemarks('')
            }
          }}
          className="space-y-3 rounded-xl border-2 border-[#0F766E]/80 bg-white p-4 text-sm shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <b className="font-mono text-slate-900">{row.inv.id}</b> ·{' '}
              <span className="font-medium text-slate-800">{dname(row.inv.dealerId)}</span>
              <span className="ml-2 text-xs text-slate-500">
                Remaining balance <b className="text-slate-900">{inr(row.out)}</b>
              </span>
            </div>
            <button type="button" onClick={() => setAmt(String(row.out))} className={btnSecondary + ' h-8 text-xs'}>
              Fill Full Balance
            </button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-xs font-medium text-slate-600">
              Amount (₹) *
              <input type="number" step="0.01" value={amt} onChange={(e) => setAmt(e.target.value)} className={inp + ' mt-1 block w-full'} required />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Date *
              <input type="date" value={date} max={reportDate} onChange={(e) => setDate(e.target.value)} className={inp + ' mt-1 block w-full'} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Method
              <select value={method} onChange={(e) => setMethod(e.target.value)} className={inp + ' mt-1 block w-full'}>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              Transaction Ref
              <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="UTR / Cheque #" className={inp + ' mt-1 block w-full'} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Remarks
              <input value={remarks} onChange={(e) => setRemarks(e.target.value)} className={inp + ' mt-1 block w-full'} />
            </label>
          </div>
          {err && (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {err}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSel('')} className={btnSecondary}>
              Cancel
            </button>
            <button className={btnPrimary + ' h-9 px-4 text-sm'}>Record payment</button>
          </div>
        </form>
      )}
      {list.length ? (
        <Wrap>
          <thead className="border-b border-slate-200 bg-slate-50/80">
            <tr>
              <Th>Invoice</Th>
              <Th>Dealer</Th>
              <Th>Invoice date</Th>
              <Th>Due date</Th>
              <Th right>Amount</Th>
              <Th right>Paid</Th>
              <Th right>Balance</Th>
              <Th>Status</Th>
              {canRecord && <Th right>Action</Th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((r: any) => (
              <tr key={r.inv.id} className="transition-colors hover:bg-slate-50/80">
                <td className="px-3.5 py-2.5 align-middle font-mono text-xs font-medium text-slate-700">{r.inv.id}</td>
                <td className="px-3.5 py-2.5 align-middle font-medium text-slate-900">{dname(r.inv.dealerId)}</td>
                <td className="px-3.5 py-2.5 align-middle whitespace-nowrap tabular-nums text-slate-600">{r.inv.date}</td>
                <td className="px-3.5 py-2.5 align-middle whitespace-nowrap tabular-nums text-slate-600">{r.inv.due}</td>
                <td className="px-3.5 py-2.5 text-right align-middle tabular-nums text-slate-700">{inr(r.inv.amount)}</td>
                <td className="px-3.5 py-2.5 text-right align-middle tabular-nums text-emerald-700">{inr(r.paid)}</td>
                <td className="px-3.5 py-2.5 text-right align-middle font-medium tabular-nums text-slate-900">{inr(r.out)}</td>
                <td className="px-3.5 py-2.5 align-middle">
                  <Badge t={r.status + (r.partial && r.status === 'Overdue' ? ' (part-paid)' : '')} c={ST[r.status]} />
                </td>
                {canRecord && (
                  <td className="px-3.5 py-2.5 text-right align-middle">
                    {r.out > 0 && (
                      <button
                        onClick={() => {
                          setSel(r.inv.id)
                          setErr('')
                          setAmt('')
                        }}
                        className={btnPrimary + ' whitespace-nowrap'}
                      >
                        Record payment
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Wrap>
      ) : (
        <Empty t="No invoices match this filter." />
      )}

      {s.payments.length > 0 && (
        <section className="space-y-2 pt-2">
          <h3 className="text-sm font-semibold text-slate-800">Recent Payment History & Controlled Reversals</h3>
          <Wrap>
            <thead className="border-b border-slate-200 bg-slate-50/80">
              <tr>
                <Th>Payment ID</Th>
                <Th>Invoice</Th>
                <Th>Date</Th>
                <Th>Method / Ref</Th>
                <Th right>Amount</Th>
                <Th>Status</Th>
                {canRecord && <Th right>Correction</Th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...s.payments]
                .reverse()
                .slice(0, 15)
                .map((p: any) => (
                  <tr key={p.id} className={p.reversed ? 'bg-slate-50/60 opacity-65' : ''}>
                    <td className="px-3.5 py-2 font-mono text-xs text-slate-600">{p.id}</td>
                    <td className="px-3.5 py-2 font-mono text-xs text-slate-800">{p.invoiceId}</td>
                    <td className="px-3.5 py-2 text-xs tabular-nums text-slate-600">{p.date}</td>
                    <td className="px-3.5 py-2 text-xs text-slate-600">
                      {p.method ?? 'Bank Transfer'} {p.reference ? `· ${p.reference}` : ''}
                    </td>
                    <td className="px-3.5 py-2 text-right text-xs font-medium tabular-nums text-slate-900">{inr(p.amount)}</td>
                    <td className="px-3.5 py-2">
                      <Badge t={p.reversed ? 'Reversed' : 'Recorded'} c={p.reversed ? LV.High : LV.Low} />
                    </td>
                    {canRecord && (
                      <td className="px-3.5 py-2 text-right">
                        {!p.reversed && (
                          <button
                            onClick={() => {
                              const reason = prompt('Enter reason for controlled payment reversal:')
                              if (reason) onReverse(p.id, reason)
                            }}
                            className="text-xs font-medium text-rose-700 hover:underline"
                          >
                            Reverse
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
            </tbody>
          </Wrap>
        </section>
      )}
    </>
  )
}
