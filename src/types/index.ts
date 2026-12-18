export type Role = 'Data Administrator' | 'Sales Head' | 'Sales Rep' | 'Accounts Team'

export type EmployeeRole = 'Sales Head' | 'Sales Rep' | 'Accounts Team'

export type Employee = {
  id: string
  name: string
  email: string
  phone: string
  role: EmployeeRole
  status: 'Active' | 'Inactive' | 'Archived'
  joiningDate: string
  regions?: string[]
  territory?: string
  reportingTo?: string
  department?: string
}

export type Dealer = {
  id: string
  name: string
  region: string
  rep: string
  terms: number
  contactPerson?: string
  phone?: string
  email?: string
  address?: string
  district?: string
  gstin?: string
  creditLimit?: number
  status?: 'Active' | 'Archived'
}

export type Invoice = {
  id: string
  dealerId: string
  date: string
  due: string
  amount: number
  terms?: number
  description?: string
  notes?: string
}

export type Payment = {
  id: string
  invoiceId: string
  date: string
  amount: number
  method?: string
  reference?: string
  remarks?: string
  reversed?: boolean
  reversalOf?: string
}

export type Followup = {
  id: string
  dealerId: string
  scheduledFor: string
  done: boolean
  contactDate?: string
  method?: string
  outcome?: string
  notes?: string
  promisedDate?: string
  promisedAmount?: number
  invoiceId?: string
}

export type CompanyProfile = {
  name: string
  gstin?: string
  address?: string
  reportingDate: string
  currency: string
  setupCompleted: boolean
  setupStep: number
}

export type ActivityLog = {
  id: string
  timestamp: string
  actor: string
  role: string
  action: string
  target: string
  details?: string
}

export type State = {
  dealers: Dealer[]
  invoices: Invoice[]
  payments: Payment[]
  followups: Followup[]
}

export type AppState = State & {
  version: number
  isDemo: boolean
  employees: Employee[]
  company: CompanyProfile
  activities: ActivityLog[]
}
