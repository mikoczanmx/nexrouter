# API Reference

Once NexRouter initializes successfully, it exposes a global `window.NexRouter` object.

---

## `NexRouter.navigate(route)`

Navigates programmatically to the specified route key.

- **Parameters:**
  - `route` (`string`): The route key defined in `nexrouter.json` under `routes`.
- **Returns:** `Promise<void>` — Resolves when the navigation completes, is skipped (if already on `route`), is cancelled by a newer navigation, or finishes handling an error.
- **Behavior:**
  - If `route` matches `currentRoute` (and `currentRoute !== null`), does nothing (no re-fetch, no duplicate history entry).
  - If `route` is not an own property of `routes`, falls back to `routing.notFoundRoute`.
  - Aborts any in-flight navigation request before starting the new fetch.

**Example:**

```js
await NexRouter.navigate("missions");
```

---

## `NexRouter.currentRoute`

Read-only getter returning the currently rendered route key.

- **Type:** `string | null`
- **Value:**
  - The active route key (e.g., `"home"`, `"missions"`, `"not-found"`).
  - `null` if the router is currently displaying the error fallback screen (`showError()`).

**Example:**

```js
console.log(NexRouter.currentRoute); // "missions"
```

---

## `NexRouter.destroy()`

Tears down the router instance.

- **Parameters:** None
- **Returns:** `void`
- **Behavior:**
  - Aborts any active fetch request.
  - Removes the global `document` `click` listener and `window` `popstate` listener.
  - Resets `currentRoute` to `null` and removes `window.NexRouter`.

**Example:**

```js
NexRouter.destroy();
```
