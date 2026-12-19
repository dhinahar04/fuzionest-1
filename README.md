
# DueBridge — Dealer Credit, Collections & Payment Management System

**DueBridge** is a web-based B2B dealer credit, invoice, payment, and follow-up management system built for distributors and manufacturing companies. It replaces scattered spreadsheets with a centralized dashboard for tracking outstanding balances, overdue invoices, ageing buckets, payment commitments, and sales representative follow-ups.

---

## 1. Key Features

- **Executive Overview Dashboard**: Live KPIs (Total Outstanding, Total Overdue, Collected This Month, Pending/Missed Follow-ups), Ageing Bucket chart, Regional Collection vs. Overdue chart, and a sortable Priority Follow-up Queue.
- **Complete Dealer Management**: Add, edit, search, filter, archive, and safely delete dealers (prevents deleting dealers with invoice/follow-up history). Tracks GSTIN, credit limit, 30/45/60-day credit terms, and assigned Sales Rep.
- **Invoice Management**: Create invoices with auto-calculated due dates, duplicate invoice number prevention, and automatic status calculation (`Not due`, `Due today`, `Partially paid`, `Overdue`, `Paid`).
- **Payment Management & Reversals**: Record full or partial payments with payment method, transaction reference, and remarks. Prevents overpayments and duplicate transaction references, and supports controlled payment reversals.
- **Follow-up & Promise Tracking**: Schedule and log calls/visits/WhatsApp/email follow-ups, record payment promises linked to specific invoices, and automatically flag missed commitments.
- **Employee & User Management**: Manage **Sales Head**, **Sales Representative**, and **Accounts Team** profiles with duplicate ID/email prevention and Activate/Deactivate/Archive controls.
- **Bulk Excel & CSV Import/Export**: Download `.xlsx` or `.csv` templates, upload spreadsheets, preview & validate rows, handle duplicates (`Skip` or `Update`), and export filtered reports.
- **Data Management & Backups**: Export full `.json` backups, restore from backup, clear demo data only, clear selected categories (with dependency checks), or perform a full reset (requires typing `RESET`).
- **First-Time Setup Wizard & In-App Help**: 10-step onboarding checklist for new company workspaces, plus an in-app Help guide and `docs/USER_GUIDE.md`.

---

## 2. Simulated Role-Based Access

DueBridge includes a **Role (simulated)** switcher in the top header to demonstrate role-specific workflows:

| Role | Responsibilities & Permissions |
| :--- | :--- |
| **Data Administrator** | Full access: Employee management, Bulk Import, **Data Management** (backups, clear demo data, full reset), plus all operational views. |
| **Sales Head** | Company-wide collection performance, all dealers & overdue monitoring, employee/dealer assignment management, follow-up review, and exports. |
| **Sales Rep** | Scoped view showing **only assigned dealers**, their invoices, and their follow-ups; can log follow-ups and payment promises. |
| **Accounts Team** | Create invoices, record full/partial payments, perform controlled payment reversals, and run bulk Excel/CSV imports and exports. |

> **Note:** The role switcher is a frontend prototype simulation for demonstration purposes and does not provide production authentication or server-side authorization.

---

## 3. Tech Stack & Project Structure

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4
- **Charts & Icons**: Recharts, Lucide React
- **Excel/CSV**: SheetJS (`xlsx`)
- **Testing**: Vitest

```text
duebridge/
├── docs/
│   ├── assumptions.md          # Fixed reporting date & business rule assumptions
│   ├── task1-one-page-note.md  # Problem & solution summary
│   └── USER_GUIDE.md           # 22-step beginner-friendly user guide
├── src/
│   ├── components/
│   │   ├── ui.tsx              # Shared table, button, input, badge primitives
│   │   ├── DealersPage.tsx     # Dealer CRUD, archive, safe delete, detail panel
│   │   ├── InvoicesPage.tsx    # Invoice creation & status tracking
│   │   ├── UsersPage.tsx       # Employee & role management
│   │   ├── ImportPage.tsx      # 10-step Excel/CSV bulk import
│   │   ├── DataManagementPage.tsx # Backup, restore, reset & activity log
│   │   ├── SetupWizard.tsx     # 10-step first-time company onboarding
│   │   └── HelpPage.tsx        # In-app quick reference guide
│   ├── data/
│   │   └── seed.ts             # Deterministic 300-dealer demo dataset
│   ├── tests/
│   │   └── credit.test.ts      # Unit tests for credit, ageing, promises & rules
│   ├── types/
│   │   └── index.ts            # TypeScript interfaces
│   ├── utils/
│   │   ├── credit.ts           # Core financial & priority calculations
│   │   ├── storage.ts          # Centralized localStorage & JSON backup service
│   │   └── importExport.ts     # Excel/CSV template, validation & import engine
│   ├── App.tsx                 # Main layout, navigation & Overview/Follow-ups/Payments
│   └── index.css               # Royal Navy & Gold theme base styles
└── package.json
```

---

## 4. How to Install and Run

### Prerequisites
- **Node.js** (v18 or newer) and **npm**

### Commands
```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Run automated unit tests
npm test

# 4. Build for production
npm run build
```

Open the local URL printed by Vite (typically `http://localhost:5173`) in your browser.

---

## 5. End-to-End Business Workflow

1. **Explore or Clear Demo Data**: DueBridge opens with a 300-dealer demonstration dataset. To use your own company data, select **Data Administrator**, open **Data Management**, and click **Clear Demo Data Only**.
2. **Company Setup**: Open **Setup** and enter your Company Name, GSTIN, and Address.
3. **Add Employees**: Open **Users** (or use **Import Data**) to add your **Sales Head**, **Sales Representatives**, and **Accounts Team** members.
4. **Add or Import Dealers**: Open **Dealers** (or **Import Data** → *4. Dealers*) to register dealers with their credit period (`30`, `45`, or `60` days) and assigned Sales Rep.
5. **Create Invoices**: Switch to **Accounts Team** (or **Data Administrator**), open **Invoices**, and create invoices. Due dates and overdue days are calculated automatically.
6. **Schedule & Log Follow-ups**: Open **Follow-ups** to schedule reminders, log call/visit outcomes, and record promised payment dates.
7. **Record Payments**: Open **Payments** to record full or partial payments. Dashboard KPIs, ageing charts, and dealer balances update immediately.
8. **Backup Regularly**: Use **Data Management → Download Full Backup (.json)** to save a portable copy of your workspace.

---

## 6. Required Company Details & Data Formats

When onboarding a new company (manually or via **Import Data**), prepare the following details in order:

1. **Company Profile**: Company Name (required), GSTIN (optional), Address/City.
2. **Employees** (`Sales Head`, `Sales Rep`, `Accounts Team`): Employee ID, Full Name, Email, Phone, Joining Date (`YYYY-MM-DD`), Territory/Regions/Department.
3. **Dealers**: Dealer ID, Business Name, Region, Credit Period (`30`, `45`, or `60`), Assigned Sales Rep, and optional Contact Person, Phone, Email, GSTIN, Credit Limit.
4. **Invoices**: Invoice Number, Dealer ID, Invoice Date (`YYYY-MM-DD`), Credit Period, Amount (`> 0`).
5. **Payments**: Payment ID, Invoice ID, Payment Date (`YYYY-MM-DD`), Amount (`> 0` and `<=` remaining balance), Method, Transaction Reference.

---

## 7. Known Limitations

- **Browser-Local Storage**: All data is persisted in the browser's `localStorage` (`duebridge-app-v2`). Clearing browser site data removes local records, and data is not shared across different browsers or devices without exporting/importing a `.json` backup.
- **Prototype Role Switcher**: Role-based views and restrictions are simulated in the frontend for demonstration and are not backed by server-side authentication.
# fuzionest-1
