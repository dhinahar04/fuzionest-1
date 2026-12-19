import { describe, it, expect } from 'vitest'
import { invoiceRow, ageing, priority, applyPayment, logFollowup, missedPromises, summaries, scope, addDays, REPORT_DATE as T } from '../utils/credit'
import { seed } from '../data/seed'
import type { State } from '../types'
const mk = (due: string, amt = 100000, pay = 0): State => ({ dealers: [{ id: 'D1', name: 'X', region: 'Chennai', rep: 'R', terms: 30 }], invoices: [{ id: 'I1', dealerId: 'D1', date: '2026-10-01', due, amount: amt }], payments: pay ? [{ id: 'P1', invoiceId: 'I1', date: '2026-11-01', amount: pay }] : [], followups: [{ id: 'F1', dealerId: 'D1', scheduledFor: T, done: false }] })
const row = (s: State) => invoiceRow(s, s.invoices[0])
describe('invoice rules', () => {
  it('due today is not overdue', () => { const r = row(mk(T)); expect(r.status).toBe('Due today'); expect(r.overdue).toBe(0) })
  it('due tomorrow is not overdue', () => expect(row(mk(addDays(T, 1))).status).toBe('Not due'))
  it('unpaid past due is overdue', () => { const r = row(mk(addDays(T, -10))); expect(r.status).toBe('Overdue'); expect(r.late).toBe(10) })
  it('partial payment reduces outstanding', () => expect(row(mk(addDays(T, -10), 100000, 40000)).out).toBe(60000))
  it('full payment marks paid', () => { const r = applyPayment(mk(addDays(T, -10)), 'I1', 100000, T); expect('state' in r && row(r.state).status).toBe('Paid') })
  it('rejects overpayment and zero', () => { expect('error' in applyPayment(mk(T), 'I1', 100001, T)).toBe(true); expect('error' in applyPayment(mk(T), 'I1', 0, T)).toBe(true) })
  it('ageing buckets', () => { const a = ageing([row(mk(addDays(T, -45)))]); expect(a['31–60 days']).toBe(100000); expect(a['Not yet due']).toBe(0) })
})
describe('priority & promises', () => {
  it('high rules', () => { expect(priority({ overdue: 1, maxLate: 31, missed: false, dueToday: false }).level).toBe('High'); expect(priority({ overdue: 100000, maxLate: 2, missed: false, dueToday: false }).level).toBe('High'); expect(priority({ overdue: 5, maxLate: 2, missed: true, dueToday: false }).level).toBe('High'); expect(priority({ overdue: 5, maxLate: 2, missed: false, dueToday: false }).level).toBe('Medium') })
  it('missed commitment detected, and cleared by payment', () => {
    let s = mk(addDays(T, -10)); const r = logFollowup(s, { dealerId: 'D1', contactDate: addDays(T, -8), method: 'Phone call', outcome: 'Payment promised', notes: '', promisedDate: addDays(T, -2), invoiceId: 'I1', nextDate: T })
    if (!('state' in r)) throw new Error(r.error); expect(missedPromises(r.state)).toHaveLength(1)
    const p = applyPayment(r.state, 'I1', 100000, T); expect('state' in p && missedPromises(p.state)).toHaveLength(0)
  })
  it('completed follow-up leaves the pending queue', () => {
    const r = logFollowup(mk(T), { dealerId: 'D1', contactDate: T, method: 'Phone call', outcome: 'Dealer unavailable', notes: '', nextDate: addDays(T, 2) }); if (!('state' in r)) throw 1
    const pend = r.state.followups.filter(f => !f.done); expect(pend).toHaveLength(1); expect(pend[0].scheduledFor).toBe(addDays(T, 2))
  })
  it('validates follow-up form', () => expect('error' in logFollowup(mk(T), { dealerId: 'D1', contactDate: T, method: 'Phone call', outcome: 'Payment promised', notes: '' })).toBe(true))
})
describe('dataset', () => {
  const s = seed()
  it('has 300 dealers and consistent totals', () => {
    expect(s.dealers).toHaveLength(300)
    const byInv = s.invoices.reduce((a, i) => a + invoiceRow(s, i).out, 0), byDealer = summaries(s).reduce((a, x) => a + x.out, 0); expect(Math.round(byInv)).toBe(Math.round(byDealer))
    expect(byInv).toBe(s.invoices.reduce((a, i) => a + i.amount, 0) - s.payments.reduce((a, p) => a + p.amount, 0))
  })
  it('region filter only keeps that region', () => expect(scope(s, 'Madurai', null).dealers.every(d => d.region === 'Madurai')).toBe(true))
  it('is deterministic', () => expect(JSON.stringify(seed())).toBe(JSON.stringify(s)))
})
