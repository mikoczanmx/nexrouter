# Troubleshooting

## 1. "NexRouter initialization failed."

**Symptoms:** The mount element displays `"NexRouter initialization failed."` and `window.NexRouter` is `undefined`.

**Common Causes:**
- **Opened via `file://` protocol:** Browsers block `fetch("./nexrouter.json")` on `file://` URLs. Serve the project over HTTP (e.g., `python -m http.server 8000`).
- **Missing `nexrouter.json`:** Ensure `nexrouter.json` is in the same directory as `index.html`.
- **Invalid JSON syntax:** Check DevTools Console for `SyntaxError` and validate `nexrouter.json` (no trailing commas or comments).
- **Schema validation error:** Check Console for `[NexRouter] Configuration error: ...` and verify all required properties in [configuration.md](./configuration.md).

---

## 2. Mount Element Not Found

**Symptoms:** Console logs `NexRouter mount element "#app" was not found.`

**Fix:**
- Ensure an element matching `app.mount` (default `#app`) exists in `index.html`.
- Ensure `<script src="./assets/js/nexrouter.js" defer></script>` uses `defer` (or is placed after the mount element).

---

## 3. "Something went wrong. NexRouter could not load this page."

**Symptoms:** Navigating to a route renders the error fallback instead of the page.

**Common Causes:**
- **Missing HTML file (HTTP 404):** Verify `source.basePath` + `routes.<name>.file` matches the actual file path on disk (case-sensitive on Linux/macOS servers).
- **Empty HTML file:** Empty or whitespace-only HTML files are rejected.
- **Unexpected `Content-Type`:** The server returned non-HTML (e.g., `application/json` or `text/plain`).
- **Network error / server stopped:** Ensure your local server is running.

---

## 4. Unsupported `routing.mode` or `source.adapter`

**Symptoms:** Console logs `Unsupported routing.mode` or `Unsupported source.adapter`.

**Fix:** NexRouter Basic only supports `"routing": { "mode": "hash" }` and `"source": { "adapter": "static" }`.

---

## 5. Unsafe Path Error

**Symptoms:** Console logs `must be a safe relative path` or `must be a safe relative file path`.

**Fix:** Remove `..` segments and external URLs (`http://`, `https://`, `//`) from `source.basePath` and `routes.<name>.file`.
