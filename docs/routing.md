# Routing Guide

## How Routes Are Defined

Routes are declared in `nexrouter.json` under the `routes` object. Each key is the route identifier, and its value specifies the HTML fragment `file` and page `title`:

```json
"routes": {
  "home": { "file": "home.html", "title": "Start" },
  "missions": { "file": "missions.html", "title": "Missions" }
}
```

## How Route Files Are Loaded

When navigating to a route, NexRouter resolves:

```text
<source.basePath><route.file>
```

For example, with `basePath: "./pages/"` and `file: "missions.html"`, it fetches `./pages/missions.html`.

The response must:
1. Return an HTTP 2xx status (`response.ok`).
2. Have a `text/html` (or `application/xhtml+xml`) `Content-Type` header if present.
3. Contain non-empty HTML text.

## How `data-nex-link` Works

NexRouter attaches a single delegated `click` listener on `document` after initialization succeeds. When a user clicks an element matching `[data-nex-link]` (or a child inside it):

```html
<a href="#missions" data-nex-link="missions">Missions</a>
```

- Normal primary clicks call `event.preventDefault()` and invoke `loadPage("missions")`.
- Modifier clicks (`Ctrl`, `Cmd`, `Shift`, `Alt`) and middle-clicks (`button !== 0`) are ignored so the browser can open links in a new tab/window normally.

## How Navigation Works

1. Resolves the route key (or `notFoundRoute` if unknown).
2. Skips work if `route === currentRoute` (when not in an error state).
3. Aborts any older in-flight fetch via `AbortController`.
4. Fetches and sanitizes the HTML fragment, updates the mount element's `innerHTML`, sets `currentRoute`, updates `document.title`, pushes `#<route>` via `history.pushState` (if `updateUrl` is `true`), and scrolls to top (if `scrollToTop` is `true`).

## How 404 Fallback Works

If a requested route key is not an own property of `config.routes` (checked with `Object.prototype.hasOwnProperty.call`), NexRouter resolves `config.routing.notFoundRoute` (e.g., `"not-found"` -> `404.html`).

If `notFoundRoute` itself is missing from `routes`, NexRouter renders the built-in `"Something went wrong."` error view and sets `currentRoute = null`.

## Browser Back / Forward Behavior

NexRouter listens to `window` `popstate`. When the user clicks Back or Forward, `getCurrentRoute()` reads `location.hash.replace("#", "") || config.app.defaultRoute` and loads that route with `push = false` so no duplicate history entry is created.

## Current Routing Limitations

- Hash routing (`#route`) only; History API paths (`/route`) are not supported.
- Exact route key matching only; dynamic parameters (`/users/:id`) and query strings (`?tab=1`) are not supported.
- No route guards or navigation hooks.
