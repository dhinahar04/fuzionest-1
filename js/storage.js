/**
 * LocalStorage persistence, state initialization, backup export/restore, and activity logging.
 * Ported from src/utils/storage.ts.
 */
import { seed, REGIONS, REPS } from './seed.js';
import { REPORT_DATE } from './credit.js';

export const STORAGE_KEY = 'duebridge-app-v2';
export const LEGACY_KEY = 'duebridge-demo-v1';
export const SCHEMA_VERSION = 2;

export function emptyState() {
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
  };
}

function seedEmployees() {
  const head = {
    id: 'EMP-SH-01',
    name: 'Rajeshwari Sundaram',
    email: 'rajeshwari.s@duebridge-demo.in',
    phone: '+91 98400 11001',
    role: 'Sales Head',
    status: 'Active',
    joiningDate: '2024-04-01',
    regions: [...REGIONS],
  };
  const reps = REPS.map((name, idx) => ({
    id: `EMP-SR-${String(idx + 1).padStart(2, '0')}`,
    name,
    email: `${name.toLowerCase().replace(/\s+/g, '.')}@duebridge-demo.in`,
    phone: `+91 98400 220${String(idx + 1).padStart(2, '0')}`,
    role: 'Sales Rep',
    status: 'Active',
    joiningDate: '2024-06-15',
    territory: REGIONS[idx % REGIONS.length],
    reportingTo: head.id,
  }));
  const accounts = [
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
  ];
  return [head, ...reps, ...accounts];
}

export function seedFullState() {
  const s = seed();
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
  };
}

export function loadAppState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.dealers) && Array.isArray(parsed.invoices)) {
        return {
          ...emptyState(),
          ...parsed,
          version: SCHEMA_VERSION,
        };
      }
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const p = JSON.parse(legacy);
      if (p && Array.isArray(p.dealers)) {
        return {
          ...seedFullState(),
          dealers: p.dealers,
          invoices: p.invoices ?? [],
          payments: p.payments ?? [],
          followups: p.followups ?? [],
        };
      }
    }
  } catch {
    // ignore storage read errors
  }
  return seedFullState();
}

export function saveAppState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function appendActivity(state, actor, role, action, target, details) {
  const entry = {
    id: 'ACT-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    timestamp: new Date().toISOString(),
    actor,
    role,
    action,
    target,
    details,
  };
  return [entry, ...(state.activities || [])].slice(0, 200);
}

export function downloadJsonBackup(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `duebridge-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function validateBackupPayload(raw) {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Backup file is not a valid JSON object.' };
  }
  if (!Array.isArray(raw.dealers) || !Array.isArray(raw.invoices)) {
    return { error: 'Backup is missing required dealers or invoices arrays.' };
  }
  return {
    state: {
      ...emptyState(),
      ...raw,
      version: SCHEMA_VERSION,
      payments: Array.isArray(raw.payments) ? raw.payments : [],
      followups: Array.isArray(raw.followups) ? raw.followups : [],
      employees: Array.isArray(raw.employees) ? raw.employees : [],
      activities: Array.isArray(raw.activities) ? raw.activities : [],
      company: { ...emptyState().company, ...(raw.company || {}) },
    },
  };
}
