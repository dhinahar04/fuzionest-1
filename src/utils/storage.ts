import type { AppState, ActivityLog, Employee } from '../types'
import { seed, REGIONS, REPS } from '../data/seed'
import { REPORT_DATE } from './credit'

export const STORAGE_KEY = 'duebridge-app-v2'
export const LEGACY_KEY = 'duebridge-demo-v1'
export const SCHEMA_VERSION = 2

export function emptyState(): AppState {
  return {
    version: SCHEMA_VERSION,
    isDemo: false,
    dealers: [],
    invoices: [],
    payments: [],
    followups: [],
    employees: [],
    company: {
      name: '',
      gstin: '',
      address: '',
      reportingDate: REPORT_DATE,
      currency: 'INR',
      setupCompleted: false,
      setupStep: 1,
    },
    activities: [],
  }
}

function seedEmployees(): Employee[] {
  const head: Employee = {
    id: 'EMP-SH-01',
    name: 'Rajeshwari Sundaram',
    email: 'rajeshwari.s@duebridge-demo.in',
    phone: '+91 98400 11001',
    role: 'Sales Head',
    status: 'Active',
    joiningDate: '2024-04-01',
    regions: [...REGIONS],
  }
  const reps: Employee[] = REPS.map((name, idx) => ({
    id: `EMP-SR-${String(idx + 1).padStart(2, '0')}`,
    name,
    email: `${name.toLowerCase().replace(/\s+/g, '.')}@duebridge-demo.in`,
    phone: `+91 98400 220${String(idx + 1).padStart(2, '0')}`,
    role: 'Sales Rep',
    status: 'Active',
    joiningDate: '2024-06-15',
    territory: REGIONS[idx % REGIONS.length],
    reportingTo: head.id,
  }))
  const accounts: Employee[] = [
    {
      id: 'EMP-AC-01',
      name: 'Kavitha Narayanan',
      email: 'kavitha.n@duebridge-demo.in',
      phone: '+91 98400 33001',
      role: 'Accounts Team',
      status: 'Active',
      joiningDate: '2024-05-10',
      department: 'Accounts Receivable & Collections',
    },
  ]
  return [head, ...reps, ...accounts]
}

export function seedFullState(): AppState {
  const s = seed()
  return {
    version: SCHEMA_VERSION,
    isDemo: true,
    dealers: s.dealers.map((d) => ({ ...d, district: d.region, status: 'Active' })),
    invoices: s.invoices,
    payments: s.payments,
    followups: s.followups,
    employees: seedEmployees(),
    company: {
      name: 'DueBridge Demo Distributors Pvt. Ltd.',
      gstin: '33AABCC1234D1Z5',
      address: 'Coimbatore, Tamil Nadu',
      reportingDate: REPORT_DATE,
      currency: 'INR',
      setupCompleted: true,
      setupStep: 10,
    },
    activities: [
      {
        id: 'ACT-1',
        timestamp: new Date().toISOString(),
        actor: 'System',
        role: 'Data Administrator',
        action: 'Loaded sample demonstration dataset',
        target: '300 dealers, 900 invoices, 10 employees',
      },
    ],
  }
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.dealers) && Array.isArray(parsed.invoices)) {
        return {
          ...emptyState(),
          ...parsed,
          version: SCHEMA_VERSION,
        }
      }
    }
    // Migrate legacy v1 state if present
    const legacy = localStorage.getItem(LEGACY_KEY)
    if (legacy) {
      const p = JSON.parse(legacy)
      if (p && Array.isArray(p.dealers)) {
        const migrated: AppState = {
          ...seedFullState(),
          dealers: p.dealers,
          invoices: p.invoices ?? [],
          payments: p.payments ?? [],
          followups: p.followups ?? [],
        }
        return migrated
      }
    }
  } catch {
    // ignore storage read errors
  }
  return seedFullState()
}

export function saveAppState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function appendActivity(
  state: AppState,
  actor: string,
  role: string,
  action: string,
  target: string,
  details?: string
): ActivityLog[] {
  const entry: ActivityLog = {
    id: 'ACT-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    timestamp: new Date().toISOString(),
    actor,
    role,
    action,
    target,
    details,
  }
  return [entry, ...state.activities].slice(0, 200)
}

export function exportBackupJson(state: AppState): string {
  return JSON.stringify(
    {
      app: 'DueBridge',
      exportedAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
      data: state,
    },
    null,
    2
  )
}

export function parseBackupJson(raw: string): { state: AppState } | { error: string } {
  try {
    const parsed = JSON.parse(raw)
    const data = parsed?.data ?? parsed
    if (
      !data ||
      !Array.isArray(data.dealers) ||
      !Array.isArray(data.invoices) ||
      !Array.isArray(data.payments) ||
      !Array.isArray(data.followups)
    ) {
      return { error: 'Invalid backup file: missing required DueBridge collections.' }
    }
    return {
      state: {
        ...emptyState(),
        ...data,
        version: SCHEMA_VERSION,
      },
    }
  } catch {
    return { error: 'Could not parse backup JSON file.' }
  }
}
