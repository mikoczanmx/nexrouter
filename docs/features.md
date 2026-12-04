# NexRouter Basic – Features

This document describes the exact capabilities of **NexRouter Core (Basic)** and distinguishes them from planned **NexRouter Pro** features.

---

## Fully Implemented

- **Hash-based client-side routing:** Resolves routes from `location.hash` (e.g., `#missions`) or `app.defaultRoute` when empty.
- **Declarative link interception:** Any element with `data-nex-link="<route>"` triggers client-side navigation on primary unmodified clicks (`Ctrl`/`Cmd`/`Shift`/`Alt`/middle-clicks are preserved for browser default behavior).
- **Dynamic HTML fragment loading:** Loads HTML fragments via `fetch()` using `source.basePath` and `source.cache`, validating HTTP status, `text/html` content type, and non-empty responses.
- **Browser history integration:** Updates `location.hash` via `history.pushState` and handles Back/Forward via `window` `popstate`.
- **Automatic document title & scroll reset:** Sets `document.title` to `"<title> | <app.name>"` and scrolls to `(0, 0)` when `routing.scrollToTop` is enabled.
- **404 fallback routing:** Unknown route keys (including prototype keys like `toString` or `constructor`) fall back to `routing.notFoundRoute`.
- **Rapid navigation cancellation:** Uses `AbortController` and a sequence token so stale in-flight requests are aborted and cannot overwrite newer routes.
- **Strict configuration validation:** Validates `app`, `routing`, `source`, and `routes` on startup with descriptive error messages.
- **Basic HTML sanitization:** Strips `<script>`, `<iframe>`, `<object>`, `<embed>`, inline `on*` attributes, and `javascript:`/`data:text/html` URLs before injecting fragments.

---

## Implemented with Limitations

- **Error UI:** Fetch/HTTP/validation errors render a built-in fallback (`"Something went wrong."`) in the mount element and reset `currentRoute` to `null`. Custom error templates or hooks are not supported.
- **Lifecycle cleanup:** `NexRouter.destroy()` removes global listeners and clears `window.NexRouter`, but per-component mount/unmount lifecycle hooks do not exist.
- **Security boundary:** Built-in sanitization mitigates common XSS vectors, but fragments should still come from trusted same-origin static files.

---

## Not Available in Basic (Planned for Pro)

- History API (`pushState` path) routing (`routing.mode: "history"`)
- Dynamic route parameters (e.g., `/missions/:id`) and query parameter parsing
- Nested routes and nested layouts
- Route guards and navigation lifecycle hooks (`beforeEach`, `afterEach`)
- Page caching and prefetching
- Non-static backend adapters (HTTP API, Flask, custom adapters)
- Plugin system
