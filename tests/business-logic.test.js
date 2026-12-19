/**
 * Unit tests for DueBridge business logic (ported from src/tests/credit.test.ts).
 * Run with: node --test DueBridge-HTML/tests/business-logic.test.js
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  invoiceRow,
  ageing,
  priority,
  applyPayment,
  logFollowup,
  missedPromises,
  summaries,
  scope,
  addDays,
  REPORT_DATE as T,
} from '../js/credit.js';
import { seed } from '../js/seed.js';

const mk = (due, amt = 100000, pay = 0) => ({
  dealers: [{ id: 'D1', name: 'X', region: 'Chennai', rep: 'R', terms: 30 }],
  invoices: [{ id: 'I1', dealerId: 'D1', date: '2026-10-01', due, amount: amt }],
  payments: pay ? [{ id: 'P1', invoiceId: 'I1', date: '2026-11-01', amount: pay }] : [],
  followups: [{ id: 'F1', dealerId: 'D1', scheduledFor: T, done: false }],
});

const row = (s) => invoiceRow(s, s.invoices[0]);

describe('invoice rules', () => {
  it('due today is not overdue', () => {
    const r = row(mk(T));
    assert.equal(r.status, 'Due today');
    assert.equal(r.overdue, 0);
  });

  it('due tomorrow is not overdue', () => {
    assert.equal(row(mk(addDays(T, 1))).status, 'Not due');
  });

  it('unpaid past due is overdue', () => {
    const r = row(mk(addDays(T, -10)));
    assert.equal(r.status, 'Overdue');
    assert.equal(r.late, 10);
  });

  it('partial payment reduces outstanding', () => {
    assert.equal(row(mk(addDays(T, -10), 100000, 40000)).out, 60000);
  });

  it('full payment marks paid', () => {
    const r = applyPayment(mk(addDays(T, -10)), 'I1', 100000, T);
    assert.ok('state' in r);
    assert.equal(row(r.state).status, 'Paid');
  });

  it('rejects overpayment and zero', () => {
    assert.ok('error' in applyPayment(mk(T), 'I1', 100001, T));
    assert.ok('error' in applyPayment(mk(T), 'I1', 0, T));
  });

  it('ageing buckets', () => {
    const a = ageing([row(mk(addDays(T, -45)))]);
    assert.equal(a['31–60 days'], 100000);
    assert.equal(a['Not yet due'], 0);
  });
});

describe('priority & promises', () => {
  it('high rules', () => {
    assert.equal(
      priority({ overdue: 1, maxLate: 31, missed: false, dueToday: false }).level,
      'High'
    );
    assert.equal(
      priority({ overdue: 100000, maxLate: 2, missed: false, dueToday: false }).level,
      'High'
    );
    assert.equal(
      priority({ overdue: 5, maxLate: 2, missed: true, dueToday: false }).level,
      'High'
    );
    assert.equal(
      priority({ overdue: 5, maxLate: 2, missed: false, dueToday: false }).level,
      'Medium'
    );
  });

  it('missed commitment detected, and cleared by payment', () => {
    const s = mk(addDays(T, -10));
    const r = logFollowup(s, {
      dealerId: 'D1',
      contactDate: addDays(T, -8),
      method: 'Phone call',
      outcome: 'Payment promised',
      notes: '',
      promisedDate: addDays(T, -2),
      invoiceId: 'I1',
      nextDate: T,
    });
    if (!('state' in r)) throw new Error(r.error);
    assert.equal(missedPromises(r.state).length, 1);

    const p = applyPayment(r.state, 'I1', 100000, T);
    assert.ok('state' in p);
    assert.equal(missedPromises(p.state).length, 0);
  });

  it('completed follow-up leaves the pending queue', () => {
    const r = logFollowup(mk(T), {
      dealerId: 'D1',
      contactDate: T,
      method: 'Phone call',
      outcome: 'Dealer unavailable',
      notes: '',
      nextDate: addDays(T, 2),
    });
    if (!('state' in r)) throw new Error(r.error);
    const pend = r.state.followups.filter((f) => !f.done);
    assert.equal(pend.length, 1);
    assert.equal(pend[0].scheduledFor, addDays(T, 2));
  });

  it('validates follow-up form', () => {
    assert.ok(
      'error' in
        logFollowup(mk(T), {
          dealerId: 'D1',
          contactDate: T,
          method: 'Phone call',
          outcome: 'Payment promised',
          notes: '',
        })
    );
  });
});

describe('dataset', () => {
  const s = seed();
  it('has 300 dealers and consistent totals', () => {
    assert.equal(s.dealers.length, 300);
    const byInv = s.invoices.reduce((a, i) => a + invoiceRow(s, i).out, 0);
    const byDealer = summaries(s).reduce((a, x) => a + x.out, 0);
    assert.equal(Math.round(byInv), Math.round(byDealer));
    assert.equal(
      byInv,
      s.invoices.reduce((a, i) => a + i.amount, 0) -
        s.payments.reduce((a, p) => a + p.amount, 0)
    );
  });

  it('region filter only keeps that region', () => {
    assert.ok(scope(s, 'Madurai', null).dealers.every((d) => d.region === 'Madurai'));
  });

  it('is deterministic', () => {
    assert.equal(JSON.stringify(seed()), JSON.stringify(s));
  });
});
