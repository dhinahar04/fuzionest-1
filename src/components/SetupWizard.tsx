import React, { useState } from 'react'
import { CheckCircle2, ArrowRight, Sparkles } from 'lucide-react'
import type { AppState, CompanyProfile } from '../types'
import { Field, btnPrimary, btnSecondary, inp } from './ui'

const STEPS = [
  { id: 1, title: 'Configure company details', tab: 'Setup' },
  { id: 2, title: 'Add Sales Head', tab: 'Users' },
  { id: 3, title: 'Add Sales Representatives', tab: 'Users' },
  { id: 4, title: 'Add Accounts Team members', tab: 'Users' },
  { id: 5, title: 'Add or import dealers', tab: 'Dealers' },
  { id: 6, title: 'Assign dealers to Sales Reps', tab: 'Dealers' },
  { id: 7, title: 'Add or import invoices', tab: 'Invoices' },
  { id: 8, title: 'Record existing payments', tab: 'Payments' },
  { id: 9, title: 'Schedule payment follow-ups', tab: 'Follow-ups' },
  { id: 10, title: 'Open the dashboard', tab: 'Overview' },
]

export function SetupWizard({
  state,
  onUpdateCompany,
  onLoadDemo,
  onNavigate,
}: {
  state: AppState
  onUpdateCompany: (company: CompanyProfile) => void
  onLoadDemo: () => void
  onNavigate: (tab: string) => void
}) {
  const [name, setName] = useState(state.company.name)
  const [gstin, setGstin] = useState(state.company.gstin ?? '')
  const [address, setAddress] = useState(state.company.address ?? '')

  const hasHead = state.employees.some((e) => e.role === 'Sales Head')
  const hasRep = state.employees.some((e) => e.role === 'Sales Rep')
  const hasAcc = state.employees.some((e) => e.role === 'Accounts Team')

  const isDone = (id: number) => {
    if (id === 1) return Boolean(state.company.name.trim())
    if (id === 2) return hasHead
    if (id === 3) return hasRep
    if (id === 4) return hasAcc
    if (id === 5) return state.dealers.length > 0
    if (id === 6) return state.dealers.some((d) => Boolean(d.rep))
    if (id === 7) return state.invoices.length > 0
    if (id === 8) return state.payments.length > 0
    if (id === 9) return state.followups.length > 0
    if (id === 10) return state.company.setupCompleted
    return false
  }

  const completedCount = STEPS.filter((s) => isDone(s.id)).length

  const saveCompany = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onUpdateCompany({
      ...state.company,
      name: name.trim(),
      gstin: gstin.trim(),
      address: address.trim(),
      setupStep: Math.max(state.company.setupStep, 2),
    })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div>
          <h2 className="text-base font-semibold text-slate-900">First-Time Setup Wizard</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Progress: <b>{completedCount} of 10 steps</b> completed. You can resume anytime or load demo data to explore.
          </p>
        </div>
        <button onClick={onLoadDemo} className={btnSecondary + ' gap-1.5 text-xs'}>
          <Sparkles size={14} className="text-[#0F766E]" /> Load Sample Demo Data
        </button>
      </div>

      <form onSubmit={saveCompany} className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">Step 1: Company Details</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Company Name *">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sri Lakshmi Distributors"
              className={inp + ' w-full'}
            />
          </Field>
          <Field label="GSTIN (optional)">
            <input
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              placeholder="33AABCS1234A1Z5"
              className={inp + ' w-full'}
            />
          </Field>
          <Field label="Address / City">
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Coimbatore, Tamil Nadu"
              className={inp + ' w-full'}
            />
          </Field>
        </div>
        <button type="submit" className={btnPrimary + ' h-9 px-4 text-sm'}>
          Save Company Details
        </button>
      </form>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {STEPS.map((s) => {
          const done = isDone(s.id)
          return (
            <div
              key={s.id}
              className={`flex items-center justify-between rounded-xl border p-3.5 ${
                done ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200/90 bg-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 size={18} className={done ? 'text-emerald-600' : 'text-slate-300'} />
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    Step {s.id}: {s.title}
                  </div>
                  <div className="text-[11px] text-slate-500">{done ? 'Completed' : 'Pending'}</div>
                </div>
              </div>
              {s.tab !== 'Setup' && (
                <button
                  onClick={() => {
                    if (s.id === 10) onUpdateCompany({ ...state.company, setupCompleted: true, setupStep: 10 })
                    onNavigate(s.tab)
                  }}
                  className={btnSecondary + ' h-8 gap-1 px-2.5 text-xs'}
                >
                  Go <ArrowRight size={12} />
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
