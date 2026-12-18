import * as XLSX from 'xlsx'
import type { AppState, Dealer, Employee, Invoice, Payment, Followup } from '../types'
import { addDays, paidOn } from './credit'

export type ImportCategory =
  | 'sales_head'
  | 'sales_rep'
  | 'accounts_team'
  | 'dealers'
  | 'invoices'
  | 'payments'
  | 'followups'

export const IMPORT_CATEGORIES: {
  id: ImportCategory
  label: string
  order: number
  description: string
  columns: string[]
  sampleRow: Record<string, string | number>
}[] = [
  {
    id: 'sales_head',
    label: 'Sales Head',
    order: 1,
    description: 'Regional sales leadership overseeing Sales Representatives.',
    columns: ['id', 'name', 'email', 'phone', 'regions', 'joiningDate', 'status'],
    sampleRow: {
      id: 'EMP-SH-01',
      name: 'Rajeshwari Sundaram',
      email: 'rajeshwari@company.in',
      phone: '+91 98400 11001',
      regions: 'Coimbatore,Salem',
      joiningDate: '2024-04-01',
      status: 'Active',
    },
  },
  {
    id: 'sales_rep',
    label: 'Sales Representatives',
    order: 2,
    description: 'Field representatives assigned to territories and dealers.',
    columns: ['id', 'name', 'email', 'phone', 'territory', 'reportingTo', 'joiningDate', 'status'],
    sampleRow: {
      id: 'EMP-SR-01',
      name: 'Arun Kumar',
      email: 'arun.kumar@company.in',
      phone: '+91 98400 22001',
      territory: 'Coimbatore',
      reportingTo: 'EMP-SH-01',
      joiningDate: '2024-06-15',
      status: 'Active',
    },
  },
  {
    id: 'accounts_team',
    label: 'Accounts Team',
    order: 3,
    description: 'Finance & accounts personnel managing invoices and payments.',
    columns: ['id', 'name', 'email', 'phone', 'department', 'joiningDate', 'status'],
    sampleRow: {
      id: 'EMP-AC-01',
      name: 'Kavitha Narayanan',
      email: 'kavitha@company.in',
      phone: '+91 98400 33001',
      department: 'Accounts Receivable',
      joiningDate: '2024-05-10',
      status: 'Active',
    },
  },
  {
    id: 'dealers',
    label: 'Dealers',
    order: 4,
    description: 'B2B dealers/distributors with credit terms (30, 45, or 60 days).',
    columns: ['id', 'name', 'contactPerson', 'phone', 'email', 'address', 'district', 'region', 'gstin', 'creditLimit', 'terms', 'rep', 'status'],
    sampleRow: {
      id: 'D001',
      name: 'Sri Murugan Traders',
      contactPerson: 'Murugan S',
      phone: '+91 98422 10001',
      email: 'accounts@srimurugan.in',
      address: '124 Avinashi Road',
      district: 'Coimbatore',
      region: 'Coimbatore',
      gstin: '33AABCS1234A1Z5',
      creditLimit: 500000,
      terms: 30,
      rep: 'Arun Kumar',
      status: 'Active',
    },
  },
  {
    id: 'invoices',
    label: 'Invoices',
    order: 5,
    description: 'Credit invoices linked to existing Dealer IDs.',
    columns: ['id', 'dealerId', 'date', 'terms', 'amount', 'description', 'notes'],
    sampleRow: {
      id: 'INV-2026-001',
      dealerId: 'D001',
      date: '2026-11-10',
      terms: 30,
      amount: 125000,
      description: 'Cement & Steel batch #44',
      notes: 'Standard 30-day credit',
    },
  },
  {
    id: 'payments',
    label: 'Payments',
    order: 6,
    description: 'Full or partial payments linked to existing Invoice IDs.',
    columns: ['id', 'invoiceId', 'date', 'amount', 'method', 'reference', 'remarks'],
    sampleRow: {
      id: 'PAY-2026-001',
      invoiceId: 'INV-2026-001',
      date: '2026-12-01',
      amount: 50000,
      method: 'Bank Transfer (NEFT/RTGS)',
      reference: 'UTR99887766',
      remarks: 'Part payment',
    },
  },
  {
    id: 'followups',
    label: 'Follow-ups',
    order: 7,
    description: 'Scheduled or completed collection follow-ups linked to Dealer IDs.',
    columns: ['id', 'dealerId', 'scheduledFor', 'done', 'contactDate', 'method', 'outcome', 'promisedDate', 'promisedAmount', 'invoiceId', 'notes'],
    sampleRow: {
      id: 'FU-2026-001',
      dealerId: 'D001',
      scheduledFor: '2026-12-15',
      done: 'false',
      contactDate: '',
      method: 'Phone call',
      outcome: '',
      promisedDate: '',
      promisedAmount: '',
      invoiceId: '',
      notes: 'Reminder call',
    },
  },
]

export function downloadTemplate(cat: ImportCategory, format: 'xlsx' | 'csv') {
  const meta = IMPORT_CATEGORIES.find((c) => c.id === cat)!
  const ws = XLSX.utils.json_to_sheet([meta.sampleRow], { header: meta.columns })
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, meta.label.slice(0, 31))
  XLSX.writeFile(wb, `duebridge-${cat}-template.${format}`, { bookType: format })
}

export function exportRecords(rows: Record<string, unknown>[], filename: string, format: 'xlsx' | 'csv') {
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Data')
  XLSX.writeFile(wb, `${filename}.${format}`, { bookType: format })
}

export async function parseSpreadsheetFile(file: File): Promise<{ rows: Record<string, string>[]; columns: string[] } | { error: string }> {
  try {
    const buf = await file.arrayBuffer()
    const wb = XLSX.read(buf, { type: 'array' })
    const sheetName = wb.SheetNames[0]
    if (!sheetName) return { error: 'The uploaded file has no sheets.' }
    const sheet = wb.Sheets[sheetName]
    const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
    if (!raw.length) return { error: 'The uploaded file contains no data rows.' }
    const columns = Object.keys(raw[0]).map((c) => c.trim())
    const rows = raw.map((r) => {
      const clean: Record<string, string> = {}
      for (const k of Object.keys(r)) {
        clean[k.trim()] = String(r[k] ?? '').trim()
      }
      return clean
    })
    return { rows, columns }
  } catch {
    return { error: 'Could not read file. Ensure it is a valid .xlsx or .csv file.' }
  }
}

const isIsoDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'))

export type ValidationResult = {
  validRows: Record<string, string>[]
  errors: { row: number; message: string }[]
  duplicates: { row: number; id: string }[]
}

export function validateImportRows(cat: ImportCategory, rows: Record<string, string>[], state: AppState): ValidationResult {
  const errors: { row: number; message: string }[] = []
  const duplicates: { row: number; id: string }[] = []
  const validRows: Record<string, string>[] = []
  const seenIds = new Set<string>()

  const existingEmpIds = new Set(state.employees.map((e) => e.id.toLowerCase()))
  const existingDealerIds = new Set(state.dealers.map((d) => d.id.toLowerCase()))
  const existingInvIds = new Set(state.invoices.map((i) => i.id.toLowerCase()))
  const existingPayIds = new Set(state.payments.map((p) => p.id.toLowerCase()))
  const existingFuIds = new Set(state.followups.map((f) => f.id.toLowerCase()))

  rows.forEach((r, idx) => {
    const rowNum = idx + 2
    const id = (r.id || '').trim()
    if (!id) {
      errors.push({ row: rowNum, message: 'Missing required "id" column.' })
      return
    }
    if (seenIds.has(id.toLowerCase())) {
      errors.push({ row: rowNum, message: `Duplicate ID "${id}" within uploaded file.` })
      return
    }
    seenIds.add(id.toLowerCase())

    if (cat === 'sales_head' || cat === 'sales_rep' || cat === 'accounts_team') {
      if (!r.name || !r.email || !r.email.includes('@') || !r.phone) {
        errors.push({ row: rowNum, message: 'Name, valid email, and phone are required.' })
        return
      }
      if (r.joiningDate && !isIsoDate(r.joiningDate)) {
        errors.push({ row: rowNum, message: 'joiningDate must be YYYY-MM-DD.' })
        return
      }
      if (existingEmpIds.has(id.toLowerCase())) duplicates.push({ row: rowNum, id })
      validRows.push(r)
    } else if (cat === 'dealers') {
      if (!r.name || !r.region || !r.rep) {
        errors.push({ row: rowNum, message: 'Dealer name, region, and assigned rep are required.' })
        return
      }
      const terms = Number(r.terms || 30)
      if (![30, 45, 60].includes(terms)) {
        errors.push({ row: rowNum, message: 'Credit terms must be 30, 45, or 60.' })
        return
      }
      if (r.creditLimit && (Number.isNaN(Number(r.creditLimit)) || Number(r.creditLimit) < 0)) {
        errors.push({ row: rowNum, message: 'creditLimit must be a non-negative number.' })
        return
      }
      if (existingDealerIds.has(id.toLowerCase())) duplicates.push({ row: rowNum, id })
      validRows.push(r)
    } else if (cat === 'invoices') {
      if (!r.dealerId || !existingDealerIds.has(r.dealerId.toLowerCase())) {
        errors.push({ row: rowNum, message: `Dealer ID "${r.dealerId}" not found. Import dealers first.` })
        return
      }
      if (!isIsoDate(r.date)) {
        errors.push({ row: rowNum, message: 'Invoice date must be YYYY-MM-DD.' })
        return
      }
      const amt = Number(r.amount)
      if (!(amt > 0)) {
        errors.push({ row: rowNum, message: 'Invoice amount must be greater than 0.' })
        return
      }
      if (existingInvIds.has(id.toLowerCase())) duplicates.push({ row: rowNum, id })
      validRows.push(r)
    } else if (cat === 'payments') {
      const inv = state.invoices.find((i) => i.id.toLowerCase() === (r.invoiceId || '').toLowerCase())
      if (!inv) {
        errors.push({ row: rowNum, message: `Invoice "${r.invoiceId}" not found. Import invoices first.` })
        return
      }
      if (!isIsoDate(r.date)) {
        errors.push({ row: rowNum, message: 'Payment date must be YYYY-MM-DD.' })
        return
      }
      const amt = Number(r.amount)
      if (!(amt > 0)) {
        errors.push({ row: rowNum, message: 'Payment amount must be greater than 0.' })
        return
      }
      const remaining = inv.amount - paidOn(state, inv.id)
      if (!existingPayIds.has(id.toLowerCase()) && amt > remaining + 0.01) {
        errors.push({ row: rowNum, message: `Payment ${amt} exceeds invoice balance (${remaining}).` })
        return
      }
      if (existingPayIds.has(id.toLowerCase())) duplicates.push({ row: rowNum, id })
      validRows.push(r)
    } else if (cat === 'followups') {
      if (!r.dealerId || !existingDealerIds.has(r.dealerId.toLowerCase())) {
        errors.push({ row: rowNum, message: `Dealer ID "${r.dealerId}" not found.` })
        return
      }
      if (!isIsoDate(r.scheduledFor)) {
        errors.push({ row: rowNum, message: 'scheduledFor must be YYYY-MM-DD.' })
        return
      }
      if (existingFuIds.has(id.toLowerCase())) duplicates.push({ row: rowNum, id })
      validRows.push(r)
    }
  })

  return { validRows, errors, duplicates }
}

export function applyImportRows(
  cat: ImportCategory,
  validRows: Record<string, string>[],
  mode: 'skip' | 'update',
  state: AppState
): { nextState: AppState; added: number; updated: number; skipped: number } {
  let added = 0
  let updated = 0
  let skipped = 0
  const next: AppState = {
    ...state,
    employees: [...state.employees],
    dealers: [...state.dealers],
    invoices: [...state.invoices],
    payments: [...state.payments],
    followups: [...state.followups],
  }

  for (const r of validRows) {
    const id = r.id.trim()
    if (cat === 'sales_head' || cat === 'sales_rep' || cat === 'accounts_team') {
      const role = cat === 'sales_head' ? 'Sales Head' : cat === 'sales_rep' ? 'Sales Rep' : 'Accounts Team'
      const emp: Employee = {
        id,
        name: r.name,
        email: r.email,
        phone: r.phone,
        role,
        status: (r.status as Employee['status']) || 'Active',
        joiningDate: r.joiningDate || state.company.reportingDate,
        regions: r.regions ? r.regions.split(',').map((x) => x.trim()).filter(Boolean) : undefined,
        territory: r.territory || undefined,
        reportingTo: r.reportingTo || undefined,
        department: r.department || undefined,
      }
      const idx = next.employees.findIndex((e) => e.id.toLowerCase() === id.toLowerCase())
      if (idx >= 0) {
        if (mode === 'update') {
          next.employees[idx] = emp
          updated++
        } else skipped++
      } else {
        next.employees.push(emp)
        added++
      }
    } else if (cat === 'dealers') {
      const d: Dealer = {
        id,
        name: r.name,
        contactPerson: r.contactPerson || undefined,
        phone: r.phone || undefined,
        email: r.email || undefined,
        address: r.address || undefined,
        district: r.district || r.region,
        region: r.region,
        gstin: r.gstin || undefined,
        creditLimit: r.creditLimit ? Number(r.creditLimit) : undefined,
        terms: Number(r.terms || 30),
        rep: r.rep,
        status: r.status === 'Archived' ? 'Archived' : 'Active',
      }
      const idx = next.dealers.findIndex((x) => x.id.toLowerCase() === id.toLowerCase())
      if (idx >= 0) {
        if (mode === 'update') {
          next.dealers[idx] = d
          updated++
        } else skipped++
      } else {
        next.dealers.push(d)
        added++
      }
    } else if (cat === 'invoices') {
      const terms = Number(r.terms || 30)
      const inv: Invoice = {
        id,
        dealerId: r.dealerId,
        date: r.date,
        terms,
        due: addDays(r.date, terms),
        amount: Math.round(Number(r.amount) * 100) / 100,
        description: r.description || undefined,
        notes: r.notes || undefined,
      }
      const idx = next.invoices.findIndex((x) => x.id.toLowerCase() === id.toLowerCase())
      if (idx >= 0) {
        if (mode === 'update') {
          next.invoices[idx] = inv
          updated++
        } else skipped++
      } else {
        next.invoices.push(inv)
        added++
      }
    } else if (cat === 'payments') {
      const pay: Payment = {
        id,
        invoiceId: r.invoiceId,
        date: r.date,
        amount: Math.round(Number(r.amount) * 100) / 100,
        method: r.method || 'Bank Transfer (NEFT/RTGS)',
        reference: r.reference || undefined,
        remarks: r.remarks || undefined,
      }
      const idx = next.payments.findIndex((x) => x.id.toLowerCase() === id.toLowerCase())
      if (idx >= 0) {
        if (mode === 'update') {
          next.payments[idx] = pay
          updated++
        } else skipped++
      } else {
        next.payments.push(pay)
        added++
      }
    } else if (cat === 'followups') {
      const fu: Followup = {
        id,
        dealerId: r.dealerId,
        scheduledFor: r.scheduledFor,
        done: r.done === 'true' || r.done === '1',
        contactDate: r.contactDate || undefined,
        method: r.method || undefined,
        outcome: r.outcome || undefined,
        promisedDate: r.promisedDate || undefined,
        promisedAmount: r.promisedAmount ? Number(r.promisedAmount) : undefined,
        invoiceId: r.invoiceId || undefined,
        notes: r.notes || undefined,
      }
      const idx = next.followups.findIndex((x) => x.id.toLowerCase() === id.toLowerCase())
      if (idx >= 0) {
        if (mode === 'update') {
          next.followups[idx] = fu
          updated++
        } else skipped++
      } else {
        next.followups.push(fu)
        added++
      }
    }
  }

  return { nextState: next, added, updated, skipped }
}
