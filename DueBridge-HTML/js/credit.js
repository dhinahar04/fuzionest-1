/**
 * Core financial calculations, credit rules, and record validation for DueBridge.
 * Ported 1-to-1 from src/utils/credit.ts.
 */

// Fixed demonstration reporting date
export const REPORT_DATE = '2026-12-15';

export const OUTCOMES = [
  'Payment promised',
  'Partial payment promised',
  'Dealer unavailable',
  'Payment disputed',
  'Follow-up required',
  'Payment received',
];

export const METHODS = [
  'Phone call',
  'In-person visit',
  'WhatsApp (manual)',
  'Email',
];

export const PAYMENT_METHODS = [
  'Bank Transfer (NEFT/RTGS)',
  'UPI',
  'Cheque',
  'Cash',
  'Demand Draft',
];

export const BUCKETS = ['Not yet due', '1–30 days', '31–60 days', '60+ days'];

// Calendar-day arithmetic in UTC so timezones never shift a date
export const day = (iso) => Date.parse(iso + 'T00:00:00Z') / 864e5;

export const addDays = (iso, n) =>
  new Date((day(iso) + n) * 864e5).toISOString().slice(0, 10);

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

export const paidOn = (s, id) =>
  s.payments
    .filter((p) => p.invoiceId === id && !p.reversed)
    .reduce((a, p) => a + p.amount, 0);

/**
 * Outstanding = invoice - payments.
 * Overdue only when due date is strictly before today.
 */
export function invoiceRow(s, inv, today = REPORT_DATE) {
  const paid = paidOn(s, inv.id);
  const out = Math.round((inv.amount - paid) * 100) / 100;
  const late = Math.max(0, day(today) - day(inv.due));
  const status =
    out <= 0
      ? 'Paid'
      : late > 0
      ? 'Overdue'
      : late === 0 && inv.due === today
      ? 'Due today'
      : paid > 0
      ? 'Partially paid'
      : 'Not due';

  return {
    inv,
    paid,
    out,
    late: out > 0 ? late : 0,
    overdue: out > 0 && late > 0 ? out : 0,
    status,
    partial: paid > 0 && out > 0,
  };
}

export const bucket = (late) =>
  late === 0
    ? 'Not yet due'
    : late <= 30
    ? '1–30 days'
    : late <= 60
    ? '31–60 days'
    : '60+ days';

export function ageing(rows) {
  const t = Object.fromEntries(BUCKETS.map((b) => [b, 0]));
  rows.forEach((r) => {
    if (r.out > 0) t[bucket(r.late)] += r.out;
  });
  return t;
}

/**
 * A promise is missed when its date passed and the linked invoice is still unpaid
 * with no payment since the promise was recorded. A newer promise on the same invoice replaces it.
 */
export function missedPromises(s, today = REPORT_DATE) {
  return s.followups.filter((f) => {
    if (!f.promisedDate || !f.invoiceId || f.promisedDate >= today) return false;
    const inv = s.invoices.find((i) => i.id === f.invoiceId);
    if (!inv) return false;
    if (inv.amount - paidOn(s, inv.id) <= 0) return false;
    if (
      s.payments.some(
        (p) => !p.reversed && p.invoiceId === inv.id && p.date >= (f.contactDate ?? '')
      )
    ) {
      return false;
    }
    return !s.followups.some(
      (g) =>
        g !== f &&
        g.invoiceId === f.invoiceId &&
        g.promisedDate &&
        (g.contactDate ?? '') > (f.contactDate ?? '')
    );
  });
}

/**
 * Transparent rules:
 * - High: >30d overdue, missed promise, or >= ₹1,00,000 overdue
 * - Medium: overdue or due today
 * - Low: otherwise
 */
export function priority(o) {
  const why = [];
  if (o.maxLate > 30) why.push(`Overdue ${o.maxLate} days (over 30)`);
  if (o.missed) why.push('Missed payment promise');
  if (o.overdue >= 100000) why.push('Overdue balance ₹1,00,000 or more');
  if (why.length) return { level: 'High', why };
  if (o.overdue > 0) return { level: 'Medium', why: [`Overdue ${o.maxLate} days`] };
  if (o.dueToday) return { level: 'Medium', why: ['Payment due today'] };
  return { level: 'Low', why: ['Not yet due, no missed promise'] };
}

export function summaries(s, today = REPORT_DATE) {
  const rows = s.invoices.map((i) => invoiceRow(s, i, today));
  const miss = missedPromises(s, today);

  return s.dealers.map((d) => {
    const r = rows.filter((x) => x.inv.dealerId === d.id);
    const out = r.reduce((a, x) => a + x.out, 0);
    const overdue = r.reduce((a, x) => a + x.overdue, 0);
    const maxLate = Math.max(0, ...r.map((x) => x.late));
    const missed = miss.some((f) => f.dealerId === d.id);
    const next = s.followups
      .filter((f) => f.dealerId === d.id && !f.done)
      .map((f) => f.scheduledFor)
      .sort()[0];
    const last = s.followups
      .filter((f) => f.dealerId === d.id && f.done)
      .map((f) => f.contactDate ?? '')
      .sort()
      .pop();
    const p = priority({
      overdue,
      maxLate,
      missed,
      dueToday: r.some((x) => x.status === 'Due today'),
    });
    const status =
      out === 0
        ? 'Paid'
        : overdue > 0
        ? 'Overdue'
        : r.some((x) => x.status === 'Due today')
        ? 'Due today'
        : 'Not due';

    return {
      d,
      out,
      overdue,
      maxLate,
      missed,
      next,
      last,
      status,
      level: p.level,
      why: p.why,
    };
  });
}

export function scope(s, region, rep) {
  const dealers = s.dealers.filter(
    (d) => (region === 'All' || d.region === region) && (!rep || d.rep === rep)
  );
  const ids = new Set(dealers.map((d) => d.id));
  const invoices = s.invoices.filter((i) => ids.has(i.dealerId));
  const iid = new Set(invoices.map((i) => i.id));
  return {
    dealers,
    invoices,
    payments: s.payments.filter((p) => iid.has(p.invoiceId)),
    followups: s.followups.filter((f) => ids.has(f.dealerId)),
  };
}

export function applyPayment(s, invoiceId, amount, date, today = REPORT_DATE) {
  const inv = s.invoices.find((i) => i.id === invoiceId);
  if (!inv) return { error: 'Invoice not found.' };
  if (!(amount > 0)) return { error: 'Enter a payment amount greater than zero.' };
  if (!date || date > today || date < inv.date) {
    return {
      error: 'Payment date must fall between the invoice date and the reporting date.',
    };
  }
  const out = inv.amount - paidOn(s, invoiceId);
  if (amount > out + 0.001) {
    return {
      error: `Amount exceeds the remaining balance of ${out > 0 ? inr(out) : '₹0'}.`,
    };
  }
  return {
    state: {
      ...s,
      payments: [
        ...s.payments,
        { id: 'PAY-' + (s.payments.length + 1), invoiceId, date, amount },
      ],
    },
  };
}

export function logFollowup(s, f, today = REPORT_DATE) {
  if (!f.dealerId) return { error: 'Choose a dealer.' };
  if (!f.contactDate || f.contactDate > today) {
    return { error: 'Contact date is required and cannot be after the reporting date.' };
  }
  if (!f.method || !f.outcome) {
    return { error: 'Choose a contact method and an outcome.' };
  }
  const promise = f.outcome.includes('promised');
  if (promise && (!f.promisedDate || f.promisedDate < f.contactDate || !f.invoiceId)) {
    return {
      error:
        'A promise needs a linked invoice and a promised date on or after the contact date.',
    };
  }
  if (f.outcome !== 'Payment received' && (!f.nextDate || f.nextDate < f.contactDate)) {
    return { error: 'Set a next follow-up date on or after the contact date.' };
  }
  const done = {
    id: 'FU-' + (s.followups.length + 1),
    dealerId: f.dealerId,
    scheduledFor: f.contactDate,
    done: true,
    contactDate: f.contactDate,
    method: f.method,
    outcome: f.outcome,
    notes: f.notes,
    promisedDate: promise ? f.promisedDate : undefined,
    promisedAmount: promise ? f.promisedAmount : undefined,
    invoiceId: promise ? f.invoiceId : undefined,
  };
  const rest = s.followups.map((x) =>
    x.dealerId === f.dealerId && !x.done ? { ...x, done: true } : x
  );
  const next =
    f.nextDate && f.outcome !== 'Payment received'
      ? [
          {
            id: 'FU-' + (s.followups.length + 2),
            dealerId: f.dealerId,
            scheduledFor: f.nextDate,
            done: false,
          },
        ]
      : [];
  return { state: { ...s, followups: [...rest, done, ...next] } };
}

export function upsertDealer(dealers, d, isEdit) {
  const id = d.id.trim();
  if (!id) return { error: 'Dealer ID is required.' };
  if (!d.name.trim()) return { error: 'Business name is required.' };
  if (!d.region.trim()) return { error: 'Region is required.' };
  if (!d.rep.trim()) return { error: 'Assigned sales representative is required.' };
  if (![30, 45, 60].includes(Number(d.terms))) {
    return { error: 'Credit period must be 30, 45, or 60 days.' };
  }
  if (d.creditLimit !== undefined && d.creditLimit < 0) {
    return { error: 'Credit limit cannot be negative.' };
  }
  const exists = dealers.some((x) => x.id.toLowerCase() === id.toLowerCase());
  if (!isEdit && exists) return { error: `Dealer ID "${id}" already exists.` };
  if (isEdit && !exists) return { error: `Dealer "${id}" not found.` };
  const clean = {
    ...d,
    id,
    name: d.name.trim(),
    status: d.status ?? 'Active',
  };
  return {
    dealers: isEdit ? dealers.map((x) => (x.id === id ? clean : x)) : [...dealers, clean],
  };
}

export function deleteDealerSafely(s, dealerId) {
  const hasInv = s.invoices.some((i) => i.dealerId === dealerId);
  const hasFu = s.followups.some((f) => f.dealerId === dealerId);
  if (hasInv || hasFu) {
    return {
      error:
        'Cannot delete dealer with existing invoices or follow-up history. Use Archive instead.',
    };
  }
  return { dealers: s.dealers.filter((d) => d.id !== dealerId) };
}

export function createInvoiceRecord(s, inv, today = REPORT_DATE) {
  const id = inv.id.trim();
  if (!id) return { error: 'Invoice number is required.' };
  if (s.invoices.some((i) => i.id.toLowerCase() === id.toLowerCase())) {
    return { error: `Invoice number "${id}" already exists.` };
  }
  if (!inv.dealerId || !s.dealers.some((d) => d.id === inv.dealerId)) {
    return { error: 'Select a valid dealer.' };
  }
  if (!inv.date || inv.date > today) {
    return { error: 'Invoice date is required and cannot be in the future.' };
  }
  if (!(inv.amount > 0)) return { error: 'Invoice amount must be greater than zero.' };
  const terms = Number(inv.terms) || 30;
  const due = addDays(inv.date, terms);
  const record = {
    id,
    dealerId: inv.dealerId,
    date: inv.date,
    due,
    amount: Math.round(inv.amount * 100) / 100,
    terms,
    description: inv.description?.trim(),
    notes: inv.notes?.trim(),
  };
  return { invoices: [...s.invoices, record] };
}

export function recordPaymentFull(s, p, today = REPORT_DATE) {
  const inv = s.invoices.find((i) => i.id === p.invoiceId);
  if (!inv) return { error: 'Invoice not found.' };
  if (!(p.amount > 0)) return { error: 'Enter a payment amount greater than zero.' };
  if (!p.date || p.date > today || p.date < inv.date) {
    return {
      error: 'Payment date must fall between the invoice date and the reporting date.',
    };
  }
  const out = Math.round((inv.amount - paidOn(s, p.invoiceId)) * 100) / 100;
  if (p.amount > out + 0.001) {
    return {
      error: `Amount exceeds the remaining balance of ${out > 0 ? inr(out) : '₹0'}.`,
    };
  }
  const ref = p.reference?.trim();
  if (
    ref &&
    s.payments.some(
      (x) => !x.reversed && x.reference?.toLowerCase() === ref.toLowerCase()
    )
  ) {
    return { error: `Transaction reference "${ref}" already exists.` };
  }
  const id = 'PAY-' + String(s.payments.length + 1).padStart(4, '0');
  return {
    payments: [
      ...s.payments,
      {
        id,
        invoiceId: p.invoiceId,
        date: p.date,
        amount: Math.round(p.amount * 100) / 100,
        method: p.method,
        reference: ref,
        remarks: p.remarks?.trim(),
      },
    ],
  };
}

export function reversePaymentRecord(payments, paymentId, reason) {
  const target = payments.find((p) => p.id === paymentId);
  if (!target) return { error: 'Payment not found.' };
  if (target.reversed) return { error: 'Payment is already reversed.' };
  if (!reason.trim()) return { error: 'Provide a reason for the reversal.' };
  return {
    payments: payments.map((p) =>
      p.id === paymentId
        ? {
            ...p,
            reversed: true,
            remarks: [p.remarks, `Reversed: ${reason.trim()}`]
              .filter(Boolean)
              .join(' | '),
          }
        : p
    ),
  };
}

export function upsertEmployee(employees, emp, isEdit) {
  const id = emp.id.trim();
  const email = emp.email.trim().toLowerCase();
  if (!id) return { error: 'Employee ID is required.' };
  if (!emp.name.trim()) return { error: 'Full name is required.' };
  if (!email || !email.includes('@')) {
    return { error: 'Valid email address is required.' };
  }
  if (!emp.phone.trim()) return { error: 'Phone number is required.' };
  const dupId = employees.some((e) => e.id.toLowerCase() === id.toLowerCase());
  if (!isEdit && dupId) return { error: `Employee ID "${id}" already exists.` };
  if (isEdit && !dupId) return { error: `Employee "${id}" not found.` };
  const dupEmail = employees.some(
    (e) =>
      e.email.toLowerCase() === email &&
      (!isEdit || e.id.toLowerCase() !== id.toLowerCase())
  );
  if (dupEmail) {
    return { error: `Email "${emp.email}" is already used by another employee.` };
  }
  const clean = {
    ...emp,
    id,
    name: emp.name.trim(),
    email: emp.email.trim(),
    phone: emp.phone.trim(),
  };
  return {
    employees: isEdit
      ? employees.map((e) => (e.id === id ? clean : e))
      : [...employees, clean],
  };
}
