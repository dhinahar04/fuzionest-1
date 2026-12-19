/**
 * Deterministic demonstration dataset generator.
 * Ported 1-to-1 from src/data/seed.ts.
 */
import { REPORT_DATE, addDays, invoiceRow } from './credit.js';

export const REGIONS = [
  'Coimbatore',
  'Chennai',
  'Madurai',
  'Salem',
  'Tiruchirappalli',
  'Tirunelveli',
];

export const REPS = [
  'Arun Kumar',
  'Priya Raman',
  'Karthik Selvam',
  'Meena Devi',
  'Vignesh Babu',
  'Lakshmi Narayan',
  'Suresh Pandian',
  'Divya Mohan',
];

const A = [
  'Sri',
  'Annai',
  'Vel',
  'Murugan',
  'Kaveri',
  'Lakshmi',
  'Ganga',
  'Thendral',
  'Pandian',
  'Chola',
  'Nila',
  'Aadhi',
];

const B = [
  'Traders',
  'Hardware',
  'Building Supplies',
  'Cements',
  'Agencies',
  'Enterprises',
  'Steel & Tiles',
  'Distributors',
];

function rng(seedVal) {
  return () => {
    seedVal |= 0;
    seedVal = (seedVal + 0x6d2b79f5) | 0;
    let t = Math.imul(seedVal ^ (seedVal >>> 15), 1 | seedVal);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic synthetic data: same output on every run.
 * Generates 300 fictional dealers, 900 invoices, payments, and follow-ups.
 */
export function seed() {
  const r = rng(2026);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const s = { dealers: [], invoices: [], payments: [], followups: [] };

  for (let i = 1; i <= 300; i++) {
    const id = 'D' + String(i).padStart(3, '0');
    s.dealers.push({
      id,
      name: `${A[i % 12]} ${pick(B)} ${i}`,
      region: REGIONS[i % 6],
      rep: REPS[i % 8],
      terms: pick([30, 45, 60]),
    });
    const d = s.dealers[i - 1];
    for (let k = 0; k < 3; k++) {
      const date = addDays(REPORT_DATE, -Math.floor(5 + r() * 130));
      const amount = Math.round((40000 + r() * 360000) / 1000) * 1000;
      const invId = `INV-${id}-${k + 1}`;
      s.invoices.push({
        id: invId,
        dealerId: id,
        date,
        due: addDays(date, d.terms),
        amount,
      });
      const x = r();
      if (x < 0.5) {
        s.payments.push({
          id: 'PAY-' + (s.payments.length + 1),
          invoiceId: invId,
          date: addDays(date, Math.min(d.terms + 8, Math.floor(10 + r() * d.terms))),
          amount,
        });
      } else if (x < 0.65) {
        s.payments.push({
          id: 'PAY-' + (s.payments.length + 1),
          invoiceId: invId,
          date: addDays(date, 5),
          amount: Math.round((amount * (0.3 + r() * 0.4)) / 100) * 100,
        });
      }
    }
  }

  s.payments.forEach((p) => {
    if (p.date > REPORT_DATE) p.date = REPORT_DATE;
  });

  let n = 0;
  const fu = (f) => s.followups.push({ id: 'FU-' + (++n), ...f });
  for (const d of s.dealers) {
    const rows = s.invoices
      .filter((i) => i.dealerId === d.id)
      .map((i) => invoiceRow(s, i))
      .filter((x) => x.out > 0);
    if (!rows.length) continue;
    const od = rows.find((x) => x.overdue > 0);
    if (od && r() < 0.3) {
      const c = addDays(REPORT_DATE, -8);
      fu({
        dealerId: d.id,
        scheduledFor: c,
        done: true,
        contactDate: c,
        method: 'Phone call',
        outcome: 'Payment promised',
        notes: 'Demo record',
        promisedDate: addDays(REPORT_DATE, r() < 0.5 ? -3 : 4),
        promisedAmount: od.out,
        invoiceId: od.inv.id,
      });
    }
    fu({
      dealerId: d.id,
      scheduledFor: addDays(REPORT_DATE, Math.floor(r() * 13) - 5),
      done: false,
    });
  }

  return s;
}
