# DueBridge — Complete Step-by-Step User Guide

Welcome to **DueBridge**, a dealer credit, invoice, payment, and follow-up management system.

> **Important Note on Storage & Roles:** DueBridge stores data in your browser's `localStorage` and uses a simulated role switcher in the top bar for demonstration. Clearing browser data removes local records, and the role switcher does not provide production authentication.

---

## 1. How to Install and Run the Project
1. Open a terminal in the project folder (`duebridge`).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## 2. How to Open the Website
- Open the URL printed by Vite (typically `http://localhost:5173`) in your browser.
- By default, DueBridge loads a **sample demonstration dataset** (300 dealers, 900 invoices, 10 employees) so you can explore immediately.

## 3. How to Remove Existing Demo Data
1. In the top header, set **Role (simulated)** to `Data Administrator`.
2. In the left sidebar, click **Data Management**.
3. Click **Clear Demo Data Only** and confirm the prompt.
4. **Expected Output:** All demo records are removed, the dashboard shows `₹0` KPIs, and empty-state instructions appear. Demo data will **not** regenerate on refresh.

## 4. How to Download a Backup
1. Go to **Data Management** in the left sidebar.
2. Click **Download Full Backup (.json)**.
3. **Expected Output:** A versioned `.json` backup file (`duebridge-backup-YYYY-MM-DD.json`) is saved to your computer.

## 5. How to Configure Company Details
1. Click **Setup** in the left sidebar.
2. Under **Step 1: Company Details**, enter **Company Name** (required), **GSTIN** (optional), and **Address / City**.
3. Click **Save Company Details**.

## 6. How to Add a Sales Head
1. Set **Role (simulated)** to `Data Administrator` or `Sales Head`.
2. Click **Users** in the left sidebar.
3. Click **Add Employee**.
4. Select **Role** = `Sales Head`, enter **Employee ID**, **Full Name**, **Email Address**, **Phone Number**, **Assigned Regions**, and **Joining Date**.
5. Click **Create Employee**.
   - *Validation:* Duplicate Employee IDs and Email addresses are blocked.

## 7. How to Add Sales Representatives
1. In **Users**, click **Add Employee**.
2. Select **Role** = `Sales Rep`, enter **Employee ID**, **Full Name**, **Email Address**, **Phone Number**, **Assigned Territory**, **Reporting Sales Head**, and **Joining Date**.
3. Click **Create Employee**.

## 8. How to Add Accounts Team Members
1. In **Users**, click **Add Employee**.
2. Select **Role** = `Accounts Team`, enter **Employee ID**, **Full Name**, **Email Address**, **Phone Number**, **Department**, and **Joining Date**.
3. Click **Create Employee**.

## 9. How to Add Dealers Manually
1. Set **Role (simulated)** to `Data Administrator`, `Sales Head`, or `Accounts Team`.
2. Click **Dealers** in the left sidebar.
3. Click **Add Dealer**.
4. Fill in **Dealer ID**, **Business Name**, **Region**, **Credit Period** (`30`, `45`, or `60` days), **Assigned Sales Rep**, and optional contact/GSTIN/credit limit fields.
5. Click **Create Dealer**.

## 10. How to Import Dealer Details Using Excel
1. Set **Role (simulated)** to `Data Administrator` or `Accounts Team`.
2. Click **Import Data** in the left sidebar.
3. Select **4. Dealers** from the category dropdown.
4. Click **Download Excel (.xlsx)** (or CSV) to get the template.
5. Fill in the dealer rows in Excel and save.
6. Click the upload box and select your `.xlsx` or `.csv` file.
7. Review the **Preview & Validation** counts, choose **Skip duplicates** or **Update existing**, and click **Confirm Import**.

## 11. How to Assign Dealers to Sales Representatives
- When adding or editing a dealer in **Dealers** (click the pencil icon on a dealer row), select the **Assigned Sales Rep** from the dropdown and click **Save Changes**.

## 12. How to Create Invoices
1. Set **Role (simulated)** to `Accounts Team` or `Data Administrator`.
2. Click **Invoices** in the left sidebar.
3. Click **Create Invoice**.
4. Enter **Invoice Number**, select **Dealer**, **Invoice Date**, **Credit Period** (due date auto-calculates), **Invoice Amount (₹)**, and optional description/notes.
5. Click **Save Invoice**.
   - *Validation:* Duplicate invoice numbers and amounts `<= 0` are rejected.

## 13. How to Record Payments
1. Set **Role (simulated)** to `Accounts Team` or `Data Administrator`.
2. Click **Payments** in the left sidebar.
3. Click **Record payment** on an open invoice row.
4. Enter **Amount (₹)** (or click **Fill Full Balance**), **Date**, **Method**, **Transaction Ref**, and **Remarks**.
5. Click **Record payment**.
   - *Validation:* Overpayments and duplicate transaction references are blocked. To correct a mistake, use **Reverse** in the **Recent Payment History** table.

## 14. How to Schedule Payment Follow-ups
1. Click **Follow-ups** in the left sidebar.
2. Select the **Dealer**, **Contact date**, **Method**, **Outcome**, **Next follow-up date**, and **Notes**.
3. Click **Save follow-up**.

## 15. How to Record Payment Commitments
1. In **Follow-ups**, set **Outcome** to `Payment promised` or `Partial payment promised`.
2. Select the **Linked invoice**, **Promised date**, and **Promised amount (₹)**.
3. Click **Save follow-up**.

## 16. How to Monitor Outstanding Balances
- View **Overview** for total outstanding, total overdue, ageing buckets, and regional charts.
- Click any dealer in **Dealers** to open their detail panel showing all invoices, payments, and follow-up history.

## 17. How to Use the Sales Head Dashboard
- Set **Role (simulated)** to `Sales Head`.
- Monitor company-wide KPIs, regional collection vs. overdue charts, the **Priority follow-up queue**, and manage **Users** and **Dealers**.

## 18. How to Use the Sales Representative Dashboard
- Set **Role (simulated)** to `Sales Rep`.
- The view automatically scopes to only your assigned dealers, their invoices, and their follow-ups.

## 19. How to Use the Accounts Team Dashboard
- Set **Role (simulated)** to `Accounts Team`.
- Create invoices in **Invoices**, record/reverse payments in **Payments**, and bulk import/export records in **Import Data**.

## 20. How to Export Reports
- In **Dealers** or **Invoices**, click **Export** to download the current filtered table as an `.xlsx` spreadsheet.
- In **Data Management**, use **Export Dealers (.xlsx)**, **Export Invoices (.xlsx)**, or **Download Full Backup (.json)**.

## 21. How to Restore Backup Data
1. Set **Role (simulated)** to `Data Administrator`.
2. Go to **Data Management**.
3. Click **Restore from Backup (.json)** and select your `.json` backup file.

## 22. How to Reset the Application
1. Set **Role (simulated)** to `Data Administrator`.
2. Go to **Data Management**.
3. Click **Reset Entire Application**.
4. Optionally click **Download Backup First**, type `RESET` in the confirmation box, and click **Confirm Full Reset**.
