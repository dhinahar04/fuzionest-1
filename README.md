# DueBridge — Dealer Credit & Collections Management System

A pure **HTML5, CSS3, and Vanilla JavaScript (ES6+)** application for managing dealer credit, invoices, payments, and collection follow-ups. Requires **no Node.js, npm, React, or build step** to run.

## How to Run

1. **Python Static Server**:
   ```bash
   python3 -m http.server 5500
   ```
   Then open `http://localhost:5500` in Chrome or Safari.

2. **VS Code Live Server**:
   Right-click `index.html` and select **Open with Live Server**.

## Project Structure

- `index.html` — Application shell, Royal Navy & Gold sidebar, sticky header, and modal container.
- `css/` — Pure CSS3 stylesheets (`style.css`, `components.css`, `dashboard.css`, `forms.css`, `responsive.css`).
- `js/` — Modular ES6+ JavaScript files for all 10 modules, business logic (`credit.js`), deterministic dataset (`seed.js`), and LocalStorage persistence (`storage.js`).
- `assets/libraries/` — Local browser builds of Chart.js, SheetJS (XLSX), and Lucide Icons.
- `docs/` — Project documentation.
- `tests/` — Unit tests for financial calculations and credit rules (`business-logic.test.js`).

## Data & Storage

All application data is stored locally in browser `localStorage` under the key `duebridge-app-v2`. Because browser `localStorage` is origin-specific (tied to hostname + port), use **Data Management → Download Full JSON Backup** before switching ports, then **Restore from JSON Backup** on the new port.

## Running Unit Tests

```bash
node --test tests/business-logic.test.js
```
