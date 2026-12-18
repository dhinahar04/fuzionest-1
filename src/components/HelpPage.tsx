import React from 'react'
import { BookOpen } from 'lucide-react'

const SECTIONS = [
  {
    title: '1. Getting Started & Removing Demo Data',
    body: 'DueBridge opens with sample demonstration data so you can explore immediately. To start with your own company data, switch the top-bar Role to "Data Administrator", open "Data Management", download a backup if needed, and click "Clear Demo Data Only" or "Reset Entire Application" (type RESET to confirm).',
  },
  {
    title: '2. First-Time Setup Wizard',
    body: 'When starting from an empty dataset, open "Setup" in the sidebar. Complete Step 1 (Company Details), then add your Sales Head, Sales Representatives, and Accounts Team in "Users". Next, add or import Dealers, Invoices, Payments, and Follow-ups.',
  },
  {
    title: '3. Managing Employees & Roles (Simulated Prototype)',
    body: 'Use "Users" to add Sales Heads, Sales Representatives, and Accounts Team members. Duplicate Employee IDs and Email addresses are blocked. Note: The top-bar Role switcher simulates role permissions in the browser for demonstration—it is not production authentication.',
  },
  {
    title: '4. Dealers, Invoices & Payments',
    body: 'Add or edit dealers in "Dealers" (30, 45, or 60-day credit). Dealers with existing invoices cannot be deleted—use Archive instead. Accounts Team can create invoices in "Invoices" (due date auto-calculates) and record full/partial payments or controlled reversals in "Payments".',
  },
  {
    title: '5. Bulk Import (Excel & CSV)',
    body: 'Open "Import Data" to download .xlsx or .csv templates. Follow the dependency order: 1. Sales Head → 2. Sales Reps → 3. Accounts Team → 4. Dealers → 5. Invoices → 6. Payments → 7. Follow-ups. Preview rows, review validation errors, and choose Skip or Update for duplicates.',
  },
  {
    title: '6. Backup, Restore & Storage Limits',
    body: 'All data is saved in your browser localStorage. Clearing browser data removes it. Use "Data Management → Download Full Backup (.json)" regularly, and "Restore from Backup" to recover.',
  },
]

export function HelpPage() {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <BookOpen size={18} className="text-[#0F766E]" /> DueBridge User Guide & Help
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Quick reference for operating DueBridge. A full 22-step guide is also available in <code>docs/USER_GUIDE.md</code>.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {SECTIONS.map((s) => (
          <div key={s.title} className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">{s.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{s.body}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
