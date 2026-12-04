# NexRouter – Manual Browser Testing Checklist

## Prerequisites

1. Start a local static web server from the project root:
   ```bash
   python -m http.server 8000
   ```
2. Open `http://localhost:8000` in a modern browser (Chrome, Firefox, Edge, or Safari).
3. Open **DevTools** (`F12`) -> **Console** and **Network** tabs.

---

## Checklist

### 1. Initialization & Configuration

| ID | Scenario | Steps to Reproduce | Expected Result | Actual Result | Status |
|----|----------|-------------------|-----------------|---------------|--------|
| MAN-01 | Initial load on root URL | Open `http://localhost:8000/`. | `home.html` renders in `#app`, `document.title` is `"Start | ASTRION"`, Console logs `"[NexRouter] Initialized successfully."`, no errors. | _Fill in_ | PASS / FAIL |
| MAN-02 | Missing `nexrouter.json` | Temporarily rename `nexrouter.json`, hard-reload page. Restore file afterward. | `#app` displays `"NexRouter initialization failed."` and Console logs an error. | _Fill in_ | PASS / FAIL |
| MAN-03 | Invalid JSON in `nexrouter.json` | Introduce a syntax error in `nexrouter.json`, hard-reload. Restore afterward. | `#app` displays `"NexRouter initialization failed."` and Console logs `SyntaxError`. | _Fill in_ | PASS / FAIL |
| MAN-04 | Unsupported adapter | Change `"adapter": "static"` to `"http"` in `nexrouter.json`, hard-reload. Restore afterward. | `#app` displays `"NexRouter initialization failed."` and Console logs `"This demo currently supports only the static adapter."`. | _Fill in_ | PASS / FAIL |

---

### 2. Navigation & Routing

| ID | Scenario | Steps to Reproduce | Expected Result | Actual Result | Status |
|----|----------|-------------------|-----------------|---------------|--------|
| MAN-05 | Link navigation | Click **Missions** in the top nav bar, then **About us**. | Each click updates `#app` without full page reload, URL hash updates (`#missions`, `#about`), title updates, page scrolls to top. | _Fill in_ | PASS / FAIL |
| MAN-06 | Programmatic navigation | In DevTools Console, run `NexRouter.navigate("home")`. | Navigates to Home, updates URL to `#home`, `NexRouter.currentRoute === "home"`. | _Fill in_ | PASS / FAIL |
| MAN-07 | Direct route URL | Open `http://localhost:8000/#missions` in a new tab. | Loads `missions.html` directly, `document.title` is `"Missions | ASTRION"`. | _Fill in_ | PASS / FAIL |
| MAN-08 | Page refresh on route | While on `#about`, press `F5` / Reload. | Reloads and renders `about.html`, `NexRouter.currentRoute === "about"`. | _Fill in_ | PASS / FAIL |
| MAN-09 | Browser Back / Forward | Navigate `Home` -> `Missions` -> `About`. Click Browser **Back** twice, then **Forward** once. | Back shows `Missions`, then `Home`; Forward shows `Missions`. | _Fill in_ | PASS / FAIL |
| MAN-10 | Non-existent route (404) | Run `NexRouter.navigate("unknown")` or open `http://localhost:8000/#unknown`. | Renders `pages/404.html` (`"Lost in space?"`), title becomes `"Not Found | ASTRION"`. | _Fill in_ | PASS / FAIL |
| MAN-11 | Same-route click (known bug check) | While on `#home`, click **Start** in the nav bar. | **Current behavior:** Re-fetches `home.html` in Network tab and pushes duplicate `#home` history entry (Back button stays on `#home`). | _Fill in_ | PASS / FAIL |
| MAN-12 | Middle-click / Ctrl+Click (known bug check) | Hold `Ctrl` (or `Cmd` on macOS) and click **Missions**. | **Current behavior:** Intercepted by router and navigates in current tab instead of opening a new tab. | _Fill in_ | PASS / FAIL |

---

### 3. HTML Loading & Error Handling

| ID | Scenario | Steps to Reproduce | Expected Result | Actual Result | Status |
|----|----------|-------------------|-----------------|---------------|--------|
| MAN-13 | Missing HTML fragment (HTTP 404) | Temporarily rename `pages/about.html`, click **About us**. Restore afterward. | `#app` shows `"Something went wrong."` / `"NexRouter could not load this page."`, Console logs `HTTP error: 404`. | _Fill in_ | PASS / FAIL |
| MAN-14 | Recovery after error | After MAN-13, click **Missions**. | `missions.html` loads normally and replaces the error screen. | _Fill in_ | PASS / FAIL |
| MAN-15 | Offline / network error | In DevTools **Network** tab, set throttling to **Offline**, click **About us**. Reset to **No throttling** afterward. | `#app` shows `"Something went wrong."` and Console logs network error. | _Fill in_ | PASS / FAIL |
| MAN-16 | Rapid navigation (known bug check) | In DevTools **Network** tab, set throttling to **Slow 3G**. Quickly click **Missions** then **About us**. | **Known bug:** If `missions.html` resolves after `about.html`, Missions overwrites About. | _Fill in_ | PASS / FAIL |
