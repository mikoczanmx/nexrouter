# NexRouter – Core Testing Plan

This testing plan covers the **currently implemented** behavior of NexRouter Core (`assets/js/nexrouter.js`) and explicitly marks planned or unimplemented scenarios as **NOT IMPLEMENTED**.

> **Framework choice:** Node.js built-in test runner (`node --test`) with `node:assert/strict`, `node:http`, and `node:vm`. Zero external dependencies, repeatable, offline-capable, and aligned with NexRouter's vanilla JavaScript architecture.

---

## 1. Configuration

| ID | Scenario | Expected Behavior (Actual Implementation) | Status |
|----|----------|-------------------------------------------|--------|
| CFG-01 | Valid JSON configuration (`nexrouter.json`) | Loads config, validates `source.adapter === "static"` and mount element, loads default route, exposes `window.NexRouter`. | Supported |
| CFG-02 | Missing configuration file (HTTP 404) | `fetch("./nexrouter.json")` returns `!response.ok`; init catches error and sets `#app` text to `"NexRouter initialization failed."`. | Supported |
| CFG-03 | Invalid JSON syntax in `nexrouter.json` | `response.json()` throws `SyntaxError`; init catches error and displays `"NexRouter initialization failed."`. | Supported |
| CFG-04 | Missing required properties (e.g., missing `source`, `app`, `routes`, `routing`) | **Partial/Bug:** Only `source.adapter` and `app.mount` are checked; missing `source` or `routes` throws `TypeError` instead of structured validation. | Supported (verifies current behavior) |
| CFG-05 | Invalid property types (e.g., `routes: "invalid"`, `config: null`) | No type validation exists; throws `TypeError` during init or navigation. | Supported (verifies current behavior) |
| CFG-06 | Unknown routes in `routes` / `defaultRoute` not in `routes` | Falls back to `routing.notFoundRoute`; if that is also missing, renders `showError()` (`"Something went wrong."`). | Supported |
| CFG-07 | Invalid adapter configuration (`source.adapter !== "static"`) | Throws `"This demo currently supports only the static adapter."`; init fails with `"NexRouter initialization failed."`. | Supported |
| CFG-08 | `routing.mode` set to `"history"` | **NOT IMPLEMENTED** — `routing.mode` is ignored; hash routing is hardcoded. | NOT IMPLEMENTED |

---

## 2. Routing

| ID | Scenario | Expected Behavior (Actual Implementation) | Status |
|----|----------|-------------------------------------------|--------|
| RTE-01 | Loading the default route | When `location.hash` is empty, `getCurrentRoute()` returns `config.app.defaultRoute` (`"home"`) and loads `home.html` without pushing history (`push = false`). | Supported |
| RTE-02 | Navigating between pages (click `[data-nex-link]` & `NexRouter.navigate`) | Fetches target HTML, updates `#app` `innerHTML`, updates `currentRoute`, `document.title`, pushes `#<route>` to `history`, scrolls to `(0, 0)`. | Supported |
| RTE-03 | Navigating to a non-existent route | Resolves to `config.routing.notFoundRoute` (`"not-found"`), loads `404.html`, sets `currentRoute` to `"not-found"` and pushes `#not-found`. | Supported |
| RTE-04 | Browser back and forward (`popstate`) | `popstate` listener calls `loadPage(getCurrentRoute(), false)` and renders the route matching `location.hash` without pushing a new history entry. | Supported |
| RTE-05 | Directly opening a route URL (e.g., `/#missions`) | `getCurrentRoute()` reads `location.hash.replace("#", "")` on init and loads `missions.html`. | Supported |
| RTE-06 | Refreshing the page on a route | Re-initializing with `location.hash = "#about"` loads `about.html` and sets `currentRoute = "about"`. | Supported |
| RTE-07 | Navigating to the current route | **Bug:** Does not short-circuit; re-fetches HTML, re-renders `#app`, and pushes a duplicate `history.pushState` entry. | Supported (verifies current behavior) |
| RTE-08 | Dynamic route parameters (e.g., `#missions/1`) | **NOT IMPLEMENTED** — Only exact keys in `config.routes` are matched. | NOT IMPLEMENTED |
| RTE-09 | Query parameters (e.g., `#missions?filter=active`) | **NOT IMPLEMENTED** — Query string is treated as part of the route name and triggers 404. | NOT IMPLEMENTED |
| RTE-10 | Route guards / lifecycle hooks | **NOT IMPLEMENTED** — Roadmap Pro feature. | NOT IMPLEMENTED |

---

## 3. HTML Loading

| ID | Scenario | Expected Behavior (Actual Implementation) | Status |
|----|----------|-------------------------------------------|--------|
| HTM-01 | Successfully loading an HTML page | Fetches `${basePath}${file}` with configured `cache`, injects HTML into mount element. | Supported |
| HTM-02 | Handling HTTP 404 responses for a page file | `!response.ok` throws `Error("HTTP error: 404")`; caught by `loadPage`, logs error, renders `showError()` (`"Something went wrong."`). | Supported |
| HTM-03 | Handling network errors (fetch rejection) | Caught by `loadPage`, logs error, renders `showError()`. | Supported |
| HTM-04 | Handling empty responses (`""`) | No empty-check exists; sets `app.innerHTML = ""`, updates `currentRoute` and `document.title` as if successful. | Supported (verifies current behavior) |
| HTM-05 | Handling malformed or unexpected content (e.g., plain text / JSON / broken HTML) | No `Content-Type` or HTML validation; injects response text directly into `app.innerHTML`. | Supported (verifies current behavior) |
| HTM-06 | Page caching / request cancellation | **NOT IMPLEMENTED** — Roadmap Pro feature. | NOT IMPLEMENTED |

---

## 4. Stability

| ID | Scenario | Expected Behavior (Actual Implementation) | Status |
|----|----------|-------------------------------------------|--------|
| STB-01 | Multiple consecutive navigations | Sequential navigations (`home` -> `missions` -> `about` -> `home`) update DOM, `currentRoute`, `document.title`, and history cleanly. | Supported |
| STB-02 | Rapid navigation between routes (overlapping async fetches) | **Known Bug:** No `AbortController` or request token; slower first request can overwrite faster second request. Test documents/verifies this behavior. | Supported (documents race condition) |
| STB-03 | Repeated initialization attempts | **Known Bug:** No init guard; running the script twice registers duplicate `click` and `popstate` listeners. | Supported (documents behavior) |
| STB-04 | Navigating after a failed request | `loadPage` catches the error and renders `showError()`; subsequent `NexRouter.navigate("about")` recovers and loads `about.html`. | Supported |
