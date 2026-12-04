# NexRouter Core – Technical Audit & Testing Report

**Audited file:** `assets/js/nexrouter.js` (132 lines)  
**Configuration:** `nexrouter.json` (42 lines)  
**Host page:** `index.html` (56 lines)  

---

## 1. Current Implementation Status

| # | Area | Status | Summary of Actual Implementation |
|---|------|--------|----------------------------------|
| 1 | Router initialization | **PARTIAL** | Auto-initializes via top-level async IIFE (`nexrouter.js` L1–132). Loads config, renders initial route, exposes `window.NexRouter`. Lacks re-initialization guard and attaches event listeners before `loadConfig()` completes. |
| 2 | JSON config loading & validation | **PARTIAL** | Fetches `./nexrouter.json` (`cache: "no-store"`), checks `!response.ok`, parses JSON, checks `config.source.adapter === "static"`, and verifies mount element exists. Missing schema/type checks for `app`, `routing`, `source.basePath`, and `routes`. `routing.mode` is ignored. |
| 3 | Route resolution | **PARTIAL** | `getCurrentRoute()` strips the first `#` from `location.hash` and falls back to `config.app.defaultRoute`. `loadPage()` looks up `config.routes[route]` without `Object.hasOwn()`, causing `Object.prototype` keys to resolve. |
| 4 | Navigation & URL updates | **PARTIAL** | Handles `[data-nex-link]` click delegation and `NexRouter.navigate(route)`. Updates `document.title`, `history.pushState`, and `window.scrollTo(0, 0)`. Has async race condition on rapid navigation, pushes duplicate history on same-route navigation, and intercepts modifier clicks. |
| 5 | Browser back/forward navigation | **IMPLEMENTED** | `window.addEventListener("popstate", ...)` calls `loadPage(getCurrentRoute(), false)` to render the hash route without pushing a new history entry. |
| 6 | Dynamic HTML loading | **IMPLEMENTED** | Fetches `${config.source.basePath}${page.file}` with `config.source.cache || "default"`, checks `!response.ok`, and assigns `app.innerHTML = html`. Does not validate `Content-Type` or empty responses. |
| 7 | 404 handling | **IMPLEMENTED** | Unknown routes fall back to `config.routing.notFoundRoute` (`"not-found"` -> `404.html`). If `notFoundRoute` is missing, falls back to `showError()`. Overwrites URL hash to `#not-found` on fallback. |
| 8 | Error handling | **PARTIAL** | `loadPage()` catches fetch/HTTP errors and renders a safe DOM error view via `showError()` (`textContent` + `replaceChildren`). Top-level `try/catch` displays `"NexRouter initialization failed."` in `#app`. However, `currentRoute` is not updated on error, and failed-init clicks throw unhandled `TypeError`s. |
| 9 | Public API | **IMPLEMENTED** | Exposes `window.NexRouter` with `navigate(route)` and getter `currentRoute`. Minimal, functional, and matches current core scope. |
| 10 | Memory leaks & event listeners | **PARTIAL** | Click delegation on `document` avoids per-element listener leaks when `app.innerHTML` is replaced. However, global `click` and `popstate` listeners are never removable (no `destroy()` API) and duplicate if the script runs twice. |
| 11 | Security (HTML & scripts) | **PARTIAL** | `showError()` and init error fallback safely use `textContent`. However, `app.innerHTML = html` injects fetched HTML without sanitization, creating a DOM-XSS vector if fetched content is untrusted or compromised. |

---

## 2. Detected Bugs

1. **Rapid Navigation Race Condition (`nexrouter.js` L50–90) — HIGH**
   - **Why it is a bug:** `loadPage()` is `async` and has no `AbortController` or request sequence ID. When two navigations overlap (e.g., Route A takes 80ms, Route B takes 5ms), Route B renders first and Route A resolves later, overwriting `app.innerHTML`, `currentRoute`, `document.title`, and `history.pushState` with stale Route A.
   - **Verified in test:** `STB-02`.

2. **Prototype Lookup Collision in Route Resolution (`nexrouter.js` L51, L55) — MEDIUM**
   - **Why it is a bug:** `config.routes[route]` accesses properties along `Object.prototype`. Navigating to `#toString`, `#constructor`, or `#valueOf` evaluates `requestedPage` as truthy (a function), bypassing the `notFoundRoute` fallback and attempting to fetch `./pages/undefined`, triggering `showError()` instead of `404.html`.
   - **Verified in test:** `RTE-03b`.

3. **Event Listeners Registered Before Initialization Completes (`nexrouter.js` L93–106) — MEDIUM**
   - **Why it is a bug:** `click` and `popstate` listeners are attached synchronously before `await loadConfig()` resolves. If a user clicks a link while `nexrouter.json` is still loading—or after initialization fails—`loadPage()` accesses `config.routes` when `config` is `undefined`, throwing an unhandled `TypeError`.

4. **Same-Route Navigation Re-fetches and Pushes Duplicate History (`nexrouter.js` L50–85) — LOW**
   - **Why it is a bug:** Navigating to `currentRoute` does not short-circuit. It re-fetches the HTML fragment and calls `history.pushState`, polluting browser history so the user must click Back multiple times.
   - **Verified in test:** `RTE-07`.

5. **Click Handler Intercepts Modifier & Non-Primary Clicks (`nexrouter.js` L93–101) — LOW**
   - **Why it is a bug:** `event.preventDefault()` is called unconditionally for `[data-nex-link]`, breaking `Ctrl+Click` / `Cmd+Click` / middle-click "Open in new tab".

6. **Repeated Initialization Duplicates Global Listeners (`nexrouter.js` L93–106) — LOW**
   - **Why it is a bug:** No guard prevents re-executing the IIFE, causing duplicate `click` and `popstate` listeners to accumulate.
   - **Verified in test:** `STB-03`.

7. **Stale `currentRoute` and Hardcoded `#app` Error Fallback (`nexrouter.js` L86–89, L126) — LOW**
   - **Why it is a bug:** `showError()` leaves `currentRoute` pointing to the previous route, and the init `catch` block hardcodes `#app` instead of `config?.app?.mount || "#app"`.

---

## 3. Missing Functionality (Core vs. Roadmap)

- **Core gaps:** Configuration schema/type validation; `basePath` trailing-slash normalization; `destroy()` lifecycle method; empty-response / `Content-Type` validation; `routing.mode` enforcement (currently ignored).
- **Pro Roadmap features (NOT IMPLEMENTED):** History API routing, dynamic route parameters, query parameters, nested routes, route guards, lifecycle hooks, page caching, prefetching, request cancellation, plugin system, and non-static adapters.

---

## 4. Security Concerns

- **Unsanitized `innerHTML` Injection (`nexrouter.js` L73):** While `<script>` tags inserted via `innerHTML` do not execute in HTML5, inline event handlers (`<img src=x onerror=...>`, `<svg onload=...>`) and `javascript:` links **do** execute. Any compromised or unexpected HTML fragment results in DOM-based XSS.
- **Unvalidated Response Content:** No `Content-Type` check ensures the fetched response is `text/html`.
- **Unnormalized `basePath` + `page.file`:** Missing path validation/normalization could produce malformed request URLs if config is misconfigured.

---

## 5. Test Coverage

- **Testing Plan:** [docs/TESTING_PLAN.md](file:///c:/Users/mikoczan/Desktop/nexrouter/docs/TESTING_PLAN.md)
- **Automated Test Suite:** [tests/nexrouter.test.js](file:///c:/Users/mikoczan/Desktop/nexrouter/tests/nexrouter.test.js) + [tests/helpers/test-env.js](file:///c:/Users/mikoczan/Desktop/nexrouter/tests/helpers/test-env.js)
- **Manual Checklist:** [docs/MANUAL_TEST_CHECKLIST.md](file:///c:/Users/mikoczan/Desktop/nexrouter/docs/MANUAL_TEST_CHECKLIST.md)
- **Framework:** Node.js built-in `node --test` + `node:assert/strict` + `node:http` local server + `node:vm` isolated browser harness (zero external dependencies).
- **Latest Run (`node --test tests/nexrouter.test.js`):**
  - Total: **27** tests across **4** suites (`Configuration`, `Routing`, `HTML Loading`, `Stability`)
  - Passed: **23**
  - Failed: **0**
  - Skipped (`NOT IMPLEMENTED`): **4** (`CFG-08`, `RTE-08`, `RTE-09`, `RTE-10`)

---

## 6. Recommended Fixes Ordered by Priority

1. **[P0 – High] Fix rapid navigation race condition:** Add an `AbortController` (aborting in-flight fetch on new navigation) and a monotonic navigation token check before mutating DOM, `currentRoute`, `document.title`, and `history`.
2. **[P1 – Medium] Use `Object.hasOwn(config.routes, route)`:** Prevent `Object.prototype` key collisions (`toString`, `constructor`, etc.) in `loadPage()`.
3. **[P1 – Medium] Register event listeners only after `loadConfig()` succeeds:** Eliminates pre-init and failed-init `TypeError`s on click/popstate.
4. **[P1 – Medium] Add basic config schema validation:** Validate `config` is a plain object with `app`, `routing`, `source`, and `routes` objects, and normalize `source.basePath`.
5. **[P2 – Low] Guard modifier clicks & same-route navigation:** Ignore clicks with `event.button !== 0` or modifier keys (`metaKey`, `ctrlKey`, `shiftKey`, `altKey`); skip re-fetch/pushState when `route === currentRoute` (or make reload explicit).
6. **[P2 – Low] Add init guard & `destroy()` method:** Prevent duplicate global listeners and allow clean teardown.
7. **[P3 – Security] Sanitize or document trust boundary for `innerHTML`:** Either integrate a lightweight HTML sanitizer / `DOMParser` allowlist or explicitly document that static fragments must be trusted same-origin HTML.

---

## 7. Recommended Next Development Steps

1. Apply the **P0–P2** core stability and bug fixes above while keeping the existing public API intact, and update the automated tests (`STB-02`, `RTE-03b`, `RTE-07`, `STB-03`) to assert the fixed behavior.
2. Run the manual browser checklist (`docs/MANUAL_TEST_CHECKLIST.md`) in Chrome/Firefox/Edge to verify real-browser behavior.
3. Add a `package.json` (or CI workflow) with `"test": "node --test tests/nexrouter.test.js"` so regression tests run on every change.
4. Only after Core is stabilized and all tests pass, begin designing NexRouter Pro features (History API mode, route params, lifecycle hooks, adapter abstraction) with explicit architectural review.
