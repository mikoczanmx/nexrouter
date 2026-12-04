# NexRouter – SPA Engine

A lightweight, configuration-driven Single-Page Application (SPA) routing engine built with vanilla JavaScript and zero external dependencies.

---

## Current Features (NexRouter Basic)

- Hash-based client-side routing (`#route`)
- Declarative link navigation via `data-nex-link` (preserving `Ctrl`/`Cmd`/`Shift`/`Alt`/middle-clicks)
- Dynamic HTML fragment loading via Fetch API
- Browser back/forward navigation (`popstate`)
- Shared application layout (`index.html` + configurable mount element)
- Validated JSON configuration (`nexrouter.json`)
- 404 route fallback (`routing.notFoundRoute`)
- Rapid navigation request cancellation (`AbortController` + sequence guard)
- HTML response validation (HTTP status, `text/html` Content-Type, non-empty body) and basic fragment sanitization
- Public API: `NexRouter.navigate(route)`, `NexRouter.currentRoute`, `NexRouter.destroy()`

---

## Quick Start

1. Start a local static web server in the project root:

   ```bash
   python -m http.server 8000
   ```

2. Open `http://localhost:8000` in your browser.

3. Edit `nexrouter.json` and add HTML fragments under `pages/` to define routes.

### Running Automated Tests

Requires Node.js 20+ (tested on Node.js 22) with zero external dependencies:

```bash
node --test tests/nexrouter.test.js
```

---

## Documentation

- [Getting Started](./docs/getting-started.md)
- [Configuration Reference](./docs/configuration.md)
- [Features Overview](./docs/features.md)
- [API Reference](./docs/api-reference.md)
- [Routing Guide](./docs/routing.md)
- [Troubleshooting](./docs/troubleshooting.md)

---

## Requirements

- A static web server is required because NexRouter loads `nexrouter.json` and HTML fragments using `fetch()`. Opening `index.html` directly via `file://` is not supported.
- No backend runtime or build step is required.

---

## Current Limitations (NexRouter Basic)

- Hash routing (`#route`) only; `routing.mode: "history"` is not implemented.
- Static route keys only; dynamic route parameters and query parameters are not supported.
- Static file adapter (`source.adapter: "static"`) only.
- No page caching, prefetching, route guards, or component lifecycle hooks.

---

## NexRouter Basic vs. Planned Pro

| Capability | NexRouter Basic (Implemented) | NexRouter Pro (Planned / Not Implemented) |
|---|---|---|
| Hash-based routing (`#route`) | Yes | Yes |
| History API path routing (`/route`) | No | Planned |
| Static HTML fragment adapter | Yes | Yes |
| HTTP / Flask / Custom adapters | No | Planned |
| Dynamic route & query parameters | No | Planned |
| Route guards & lifecycle hooks | No | Planned |
| Page caching & prefetching | No | Planned |
| Plugin system | No | Planned |

---

## License

- **NexRouter Basic** – Open source GNU v3
- **NexRouter Pro** – Planned advanced edition (not yet implemented)
