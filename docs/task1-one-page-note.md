# DueBridge: Dealer Credit & Collections Intelligence (Task 1 note)

**Problem.** A building-materials manufacturer sells on 30 to 60 day credit to about 300 Tamil Nadu dealers. Payments are tracked in Excel, follow-ups are phone calls that reps forget, and the sales head learns who owes what only at month end.

**Users.** Sales Head (needs the overall picture and who to chase), Sales Representative (needs a daily list of dealers to call and a place to record outcomes), Accounts Team (maintains invoice and payment records).

**Top three pain points (from the brief; priorities are our assumption).**
1. Payment information is scattered across manually maintained Excel files.
2. Follow-ups are missed or inconsistent.
3. The sales head has no view of outstanding and overdue amounts until month end.

**Solution.** One shared view. The Sales Head dashboard shows total outstanding, overdue, month collections and pending follow-ups, an ageing chart, regional collections, and a priority queue with a plain-language reason for each priority. Reps log follow-ups and promise-to-pay dates, and payments update every figure immediately.

**Goal.** Give the sales head a live view of collections and make sure every overdue dealer gets a timely, recorded follow-up.

**Success measurement (proposed pilot targets, not achieved results; collect a baseline first).**
- Missed follow-ups down 50% in 60 days: scheduled follow-ups with no logged outcome by due date.
- Overdue value down 20% in 90 days: overdue ₹ at start versus end.
- At least 90% of scheduled follow-ups completed: completed divided by scheduled.
- Outstanding report prepared in under 2 minutes: timed from opening the dashboard.

**Excluded from Version 1: automated WhatsApp/SMS reminders.** Version 1 must first make invoice data accurate and follow-ups consistent. Automated messages add integration cost, messaging permissions and delivery handling, and would send wrong reminders if the underlying data is wrong. Reconsider in Version 2 once the core workflow is validated.
