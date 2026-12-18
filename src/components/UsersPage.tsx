import React, { useState } from 'react'
import { UserPlus, Search, Edit2, Archive, CheckCircle2, Ban } from 'lucide-react'
import type { AppState, Employee, EmployeeRole, Role } from '../types'
import { upsertEmployee } from '../utils/credit'
import { REGIONS } from '../data/seed'
import { Badge, Empty, Field, ST, Th, Wrap, btnPrimary, btnSecondary, inp } from './ui'

export function UsersPage({
  state,
  role,
  onSaveEmployees,
  onToast,
}: {
  state: AppState
  role: Role
  onSaveEmployees: (employees: Employee[], action: string, target: string) => void
  onToast: (msg: string) => void
}) {
  const canManage = role === 'Data Administrator' || role === 'Sales Head'
  const [filterRole, setFilterRole] = useState<'All' | EmployeeRole>('All')
  const [filterStatus, setFilterStatus] = useState<'All' | 'Active' | 'Inactive' | 'Archived'>('All')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Employee | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [err, setErr] = useState('')

  const salesHeads = state.employees.filter((e) => e.role === 'Sales Head' && e.status === 'Active')

  const filtered = state.employees.filter((e) => {
    if (filterRole !== 'All' && e.role !== filterRole) return false
    if (filterStatus !== 'All' && e.status !== filterStatus) return false
    if (search && !(e.name + e.id + e.email).toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const startNew = (defaultRole: EmployeeRole = 'Sales Rep') => {
    setErr('')
    setIsNew(true)
    setEditing({
      id: '',
      name: '',
      email: '',
      phone: '',
      role: defaultRole,
      status: 'Active',
      joiningDate: state.company.reportingDate,
      regions: defaultRole === 'Sales Head' ? ['Coimbatore'] : undefined,
      territory: defaultRole === 'Sales Rep' ? 'Coimbatore' : undefined,
      reportingTo: defaultRole === 'Sales Rep' ? salesHeads[0]?.id ?? '' : undefined,
      department: defaultRole === 'Accounts Team' ? 'Accounts Receivable' : undefined,
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const res = upsertEmployee(state.employees, editing, !isNew)
    if ('error' in res) {
      setErr(res.error)
      return
    }
    onSaveEmployees(res.employees, isNew ? 'Created employee' : 'Updated employee', `${editing.id} (${editing.name})`)
    onToast(isNew ? 'Employee added.' : 'Employee updated.')
    setEditing(null)
  }

  const setStatus = (emp: Employee, status: Employee['status']) => {
    const next = state.employees.map((x) => (x.id === emp.id ? { ...x, status } : x))
    onSaveEmployees(next, `Set employee ${status}`, `${emp.id} (${emp.name})`)
    onToast(`${emp.name} marked ${status}.`)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Employee & User Management</h2>
          <p className="text-xs text-slate-500">
            Manage Sales Heads, Sales Representatives, and Accounts Team members.
            {!canManage && ' (Read-only in current role; switch to Data Administrator or Sales Head to edit.)'}
          </p>
        </div>
        {canManage && (
          <button onClick={() => startNew('Sales Rep')} className={btnPrimary + ' h-9 gap-1.5 px-3.5 text-sm'}>
            <UserPlus size={15} /> Add Employee
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <label className="relative flex items-center">
          <Search size={14} className="pointer-events-none absolute left-3 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name, email..."
            className={inp + ' w-56 pl-8'}
          />
        </label>
        <select value={filterRole} onChange={(e) => setFilterRole(e.target.value as any)} className={inp}>
          <option value="All">All Roles</option>
          <option value="Sales Head">Sales Head</option>
          <option value="Sales Rep">Sales Rep</option>
          <option value="Accounts Team">Accounts Team</option>
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as any)} className={inp}>
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
          <option value="Archived">Archived</option>
        </select>
        <span className="ml-auto text-xs font-medium text-slate-500">{filtered.length} employees</span>
      </div>

      {editing && (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border-2 border-[#0F766E]/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">{isNew ? 'Add New Employee' : `Edit ${editing.id}`}</h3>
            <button type="button" onClick={() => setEditing(null)} className={btnSecondary}>
              Cancel
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Employee ID *">
              <input
                required
                disabled={!isNew}
                value={editing.id}
                onChange={(e) => setEditing({ ...editing, id: e.target.value })}
                placeholder="e.g. EMP-SR-09"
                className={inp + ' w-full disabled:bg-slate-100'}
              />
            </Field>
            <Field label="Full Name *">
              <input
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Email Address *">
              <input
                type="email"
                required
                value={editing.email}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Phone Number *">
              <input
                required
                value={editing.phone}
                onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Role *">
              <select
                value={editing.role}
                onChange={(e) => setEditing({ ...editing, role: e.target.value as EmployeeRole })}
                className={inp + ' w-full'}
              >
                <option value="Sales Head">Sales Head</option>
                <option value="Sales Rep">Sales Rep</option>
                <option value="Accounts Team">Accounts Team</option>
              </select>
            </Field>
            <Field label="Joining Date *">
              <input
                type="date"
                required
                value={editing.joiningDate}
                onChange={(e) => setEditing({ ...editing, joiningDate: e.target.value })}
                className={inp + ' w-full'}
              />
            </Field>
            <Field label="Account Status">
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as Employee['status'] })}
                className={inp + ' w-full'}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Archived">Archived</option>
              </select>
            </Field>

            {editing.role === 'Sales Head' && (
              <Field label="Assigned Regions (comma-separated)">
                <input
                  value={(editing.regions ?? []).join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      regions: e.target.value.split(',').map((x) => x.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Coimbatore, Salem"
                  className={inp + ' w-full'}
                />
              </Field>
            )}
            {editing.role === 'Sales Rep' && (
              <>
                <Field label="Assigned Territory">
                  <select
                    value={editing.territory ?? REGIONS[0]}
                    onChange={(e) => setEditing({ ...editing, territory: e.target.value })}
                    className={inp + ' w-full'}
                  >
                    {REGIONS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Reporting Sales Head">
                  <select
                    value={editing.reportingTo ?? ''}
                    onChange={(e) => setEditing({ ...editing, reportingTo: e.target.value })}
                    className={inp + ' w-full'}
                  >
                    <option value="">None</option>
                    {salesHeads.map((sh) => (
                      <option key={sh.id} value={sh.id}>
                        {sh.id} · {sh.name}
                      </option>
                    ))}
                  </select>
                </Field>
              </>
            )}
            {editing.role === 'Accounts Team' && (
              <Field label="Department">
                <input
                  value={editing.department ?? ''}
                  onChange={(e) => setEditing({ ...editing, department: e.target.value })}
                  placeholder="Accounts Receivable"
                  className={inp + ' w-full'}
                />
              </Field>
            )}
          </div>
          {err && (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {err}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button type="submit" className={btnPrimary + ' h-9 px-4 text-sm'}>
              {isNew ? 'Create Employee' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {filtered.length ? (
        <Wrap>
          <thead className="border-b border-slate-200 bg-slate-50/80">
            <tr>
              <Th>ID</Th>
              <Th>Name</Th>
              <Th>Role</Th>
              <Th>Email & Phone</Th>
              <Th>Territory / Dept</Th>
              <Th>Joined</Th>
              <Th>Status</Th>
              {canManage && <Th right>Actions</Th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((emp) => {
              const assignedCount =
                emp.role === 'Sales Rep' ? state.dealers.filter((d) => d.rep === emp.name).length : null
              return (
                <tr key={emp.id} className="hover:bg-slate-50/80">
                  <td className="px-3.5 py-2.5 font-mono text-xs text-slate-500">{emp.id}</td>
                  <td className="px-3.5 py-2.5 font-medium text-slate-900">
                    {emp.name}
                    {assignedCount !== null && (
                      <div className="text-xs font-normal text-slate-500">{assignedCount} assigned dealers</div>
                    )}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-700">{emp.role}</td>
                  <td className="px-3.5 py-2.5 text-xs text-slate-600">
                    <div>{emp.email}</div>
                    <div className="text-slate-400">{emp.phone}</div>
                  </td>
                  <td className="px-3.5 py-2.5 text-xs text-slate-600">
                    {emp.role === 'Sales Head' && (emp.regions?.join(', ') || 'All')}
                    {emp.role === 'Sales Rep' && (emp.territory || '—')}
                    {emp.role === 'Accounts Team' && (emp.department || 'Accounts')}
                  </td>
                  <td className="px-3.5 py-2.5 text-xs tabular-nums text-slate-600">{emp.joiningDate}</td>
                  <td className="px-3.5 py-2.5">
                    <Badge t={emp.status} c={ST[emp.status]} />
                  </td>
                  {canManage && (
                    <td className="px-3.5 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          title="Edit"
                          onClick={() => {
                            setIsNew(false)
                            setErr('')
                            setEditing(emp)
                          }}
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F766E]"
                        >
                          <Edit2 size={14} />
                        </button>
                        {emp.status === 'Active' ? (
                          <button
                            title="Deactivate"
                            onClick={() => setStatus(emp, 'Inactive')}
                            className="rounded p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
                          >
                            <Ban size={14} />
                          </button>
                        ) : (
                          <button
                            title="Activate"
                            onClick={() => setStatus(emp, 'Active')}
                            className="rounded p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            <CheckCircle2 size={14} />
                          </button>
                        )}
                        {emp.status !== 'Archived' && (
                          <button
                            title="Archive"
                            onClick={() => setStatus(emp, 'Archived')}
                            className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Archive size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </Wrap>
      ) : (
        <Empty
          t="No employees found."
          action={
            canManage ? (
              <button onClick={() => startNew('Sales Rep')} className={btnPrimary}>
                Add First Employee
              </button>
            ) : undefined
          }
        />
      )}
    </div>
  )
}
