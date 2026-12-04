# Configuration Reference (`nexrouter.json`)

NexRouter Basic reads its configuration from `./nexrouter.json` on startup. All configuration properties are validated during initialization.

---

## `app` (object, **required**)

| Property | Type | Required | Default | Allowed Values | Description | When Missing / Invalid |
|---|---|---|---|---|---|---|
| `app.name` | `string` | Yes | — | Non-empty string | Application name appended to `document.title` (`"<Route Title> \| <app.name>"`). | Initialization fails with validation error. |
| `app.mount` | `string` | No | `"#app"` | Valid CSS selector (non-empty string) | Selector for the DOM element where page HTML is rendered. | If invalid type/empty: init fails. If selector matches no element: init fails. |
| `app.defaultRoute` | `string` | Yes | — | Non-empty string | Route key loaded when `location.hash` is empty. | Initialization fails with validation error. |

---

## `routing` (object, **required**)

| Property | Type | Required | Default | Allowed Values | Description | When Missing / Invalid |
|---|---|---|---|---|---|---|
| `routing.mode` | `string` | No | `"hash"` | `"hash"` only | Routing mode. **Note:** `"history"` mode is reserved for NexRouter Pro and is **not supported** in Basic. | Any value other than `"hash"` throws an unsupported mode error at startup. |
| `routing.updateUrl` | `boolean` | No | `true` | `true`, `false` | Whether `history.pushState` updates the URL hash on navigation. | Non-boolean value fails validation. |
| `routing.scrollToTop` | `boolean` | No | `true` | `true`, `false` | Whether `window.scrollTo(0, 0)` runs after rendering a page. | Non-boolean value fails validation. |
| `routing.notFoundRoute` | `string` | Yes | — | Non-empty string | Route key rendered when a requested route is not defined in `routes`. | Initialization fails with validation error. |

---

## `source` (object, **required**)

| Property | Type | Required | Default | Allowed Values | Description | When Missing / Invalid |
|---|---|---|---|---|---|---|
| `source.adapter` | `string` | Yes | — | `"static"` only | Content adapter. Only `"static"` is supported in NexRouter Basic. | Any other value throws an unsupported adapter error. |
| `source.basePath` | `string` | Yes | — | Safe relative path (no `..`, no protocol/scheme) | Base directory for HTML fragments. Normalized to end with `/`. | Missing, non-string, or unsafe path fails validation. |
| `source.cache` | `string` | No | `"default"` | Valid Fetch cache mode string (e.g., `"no-store"`, `"default"`) | Passed as `cache` option to `fetch()` for page fragments. | Empty or non-string value fails validation. |

---

## `routes` (object, **required**)

A non-empty map of route keys to route definition objects. Each route key (e.g., `"home"`) corresponds to `#home` in the URL and `data-nex-link="home"` in HTML.

Each route object must contain:

| Property | Type | Required | Default | Allowed Values | Description | When Missing / Invalid |
|---|---|---|---|---|---|---|
| `routes.<name>.file` | `string` | Yes | — | Safe relative file path (no `..`, no protocol/scheme) | HTML fragment filename relative to `source.basePath`. | Missing or unsafe path fails validation. |
| `routes.<name>.title` | `string` | Yes | — | Non-empty string | Page title used in `document.title`. | Missing or empty string fails validation. |

---

## Complete Example

```json
{
  "app": {
    "name": "ASTRION",
    "mount": "#app",
    "defaultRoute": "home"
  },
  "routing": {
    "mode": "hash",
    "updateUrl": true,
    "scrollToTop": true,
    "notFoundRoute": "not-found"
  },
  "source": {
    "adapter": "static",
    "basePath": "./pages/",
    "cache": "no-store"
  },
  "routes": {
    "home": {
      "file": "home.html",
      "title": "Start"
    },
    "missions": {
      "file": "missions.html",
      "title": "Missions"
    },
    "about": {
      "file": "about.html",
      "title": "About us"
    },
    "not-found": {
      "file": "404.html",
      "title": "Not Found"
    }
  }
}
```
