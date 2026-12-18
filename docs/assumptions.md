# Assumptions and limitations
- All data is synthetic and deterministic (300 fictional dealers, 3 invoices each, seeded generator in `src/data/seed.ts`).
- Reporting date is fixed at **2026-12-15** (`REPORT_DATE` in `src/utils/credit.ts`) so results are repeatable.
- Credit terms are 30, 45 or 60 days. An invoice due today is not overdue.
- Priority rules are demonstration assumptions, not company policy: High = over 30 days overdue, or a missed promise, or ₹1,00,000+ overdue; Medium = overdue or due today; Low otherwise. They are rule-based, not AI.
- A promise is linked to one invoice and counts as missed only if that invoice is still unpaid after the promised date and no payment was recorded after the promise. A newer promise on the same invoice replaces the older one.
- "Sales Rep" role is a prototype switch (fixed to the first rep), not authentication.
- Data persists in browser LocalStorage; corrupted data falls back to the seed. Payments are simulated.
- Success targets are proposals; no real user research was done.
