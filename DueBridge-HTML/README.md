# DueBridge — Dealer Credit & Collections Management System (HTML5 / CSS3 / Vanilla JS)

This is the pure **HTML5, CSS3, and Vanilla JavaScript (ES6+)** migration of the DueBridge application. It requires **no Node.js, npm, Vite, React, or build step** to run.

## How to Run

1. **VS Code Live Server**: Right-click `DueBridge-HTML/index.html` and select **Open with Live Server**.
2. **Python Static Server**:
   ```bash
   cd DueBridge-HTML
   python3 -m http.server 8080
   ```
   Then open `http://localhost:8080` in Chrome or Safari.

## Project Structure

- `index.html` — Application shell, sidebar, header, and modal container.
- `css/` — Pure CSS3 stylesheets (`style.css`, `components.css`, `dashboard.css`, `forms.css`, `responsive.css`).
- `js/` — Modular ES6+ JavaScript files for all 10 modules, business logic (`credit.js`), deterministic dataset (`seed.js`), and LocalStorage persistence (`storage.js`).
- `assets/libraries/` — Local browser builds of Chart.js, SheetJS (XLSX), and Lucide Icons.
- `tests/business-logic.test.js` — Ported unit tests for financial calculations and credit rules.

## Running Unit Tests

```bash
node --test DueBridge-HTML/tests/business-logic.test.js
```
