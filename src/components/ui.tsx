import React from 'react'

export const LV: Record<string, string> = {
  High: 'bg-rose-50 text-rose-700 ring-rose-200/80',
  Medium: 'bg-amber-50 text-amber-700 ring-amber-200/80',
  Low: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
}

export const ST: Record<string, string> = {
  Overdue: LV.High,
  'Due today': LV.Medium,
  Paid: LV.Low,
  'Partially paid': 'bg-sky-50 text-sky-700 ring-sky-200/80',
  Active: LV.Low,
  Inactive: 'bg-slate-100 text-slate-600 ring-slate-200',
  Archived: 'bg-slate-100 text-slate-500 ring-slate-200',
}

export const inp =
  'h-9 rounded-lg border border-stone-300/90 bg-white px-3 text-sm text-slate-800 shadow-2xs transition-colors placeholder:text-slate-400 hover:border-stone-400 focus:border-[#312E81] focus:outline-none'

export const btnPrimary =
  'inline-flex items-center justify-center rounded-lg bg-[#1E1B4B] px-3 py-1.5 text-xs font-medium text-amber-50 shadow-2xs ring-1 ring-amber-400/20 transition-colors hover:bg-[#312E81] active:bg-[#1E1B4B] disabled:opacity-40'

export const btnSecondary =
  'inline-flex h-9 items-center justify-center rounded-lg border border-slate-300/90 bg-white px-3 text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-40'

export const btnDanger =
  'inline-flex h-9 items-center justify-center rounded-lg bg-rose-600 px-3 text-sm font-medium text-white shadow-2xs transition-colors hover:bg-rose-700 disabled:opacity-40'

export const Badge = ({ t, c }: { t: string; c?: string }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
      c ?? 'bg-slate-50 text-slate-700 ring-slate-200'
    }`}
  >
    {t}
  </span>
)

export const Lv = ({ l }: { l: string }) => (
  <Badge t={(l === 'High' ? '▲ ' : l === 'Medium' ? '● ' : '▽ ') + l} c={LV[l]} />
)

export const Th = ({
  children,
  on,
  right,
}: {
  children: React.ReactNode
  on?: () => void
  right?: boolean
}) => (
  <th
    className={`px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap ${
      right ? 'text-right' : 'text-left'
    }`}
  >
    {on ? (
      <button
        onClick={on}
        className={`inline-flex items-center gap-1 font-semibold uppercase tracking-wider hover:text-[#312E81] ${
          right ? 'flex-row-reverse' : ''
        }`}
      >
        {children} <span className="text-[10px] opacity-70">↕</span>
      </button>
    ) : (
      children
    )}
  </th>
)

export const Wrap = ({ children }: { children: React.ReactNode }) => (
  <div className="overflow-x-auto rounded-xl border border-slate-200/90 bg-white shadow-xs">
    <table className="w-full border-collapse text-sm">{children}</table>
  </div>
)

export const Empty = ({ t, action }: { t: string; action?: React.ReactNode }) => (
  <div className="rounded-xl border border-dashed border-slate-300 bg-white/80 p-8 text-center text-sm text-slate-500">
    <p>{t}</p>
    {action && <div className="mt-3">{action}</div>}
  </div>
)

export const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block text-xs font-medium text-slate-600">
    {label}
    <div className="mt-1 text-sm text-slate-900">{children}</div>
  </label>
)
