(async function () {
  // P1.8: Prevent duplicate initialization and duplicate global listeners
  if (window.__NEXROUTER_INITIALIZED__ || window.NexRouter) {
    console.warn("[NexRouter] Already initialized. Skipping duplicate initialization.");
    return;
  }

  let config = null;
  let app = null;
  let currentRoute = null;
  let mountSelector = "#app";
  let navigationSeq = 0;
  let activeController = null;
  let clickHandler = null;
  let popstateHandler = null;

  function isPlainObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  // P1.6: Normalize basePath to always end with a single "/"
  function normalizeBasePath(basePath) {
    const trimmed = basePath.trim();
    return trimmed.replace(/\/+$/, "") + "/";
  }

  // Security: Ensure configured paths are relative and free of traversal or unsafe schemes
  function isSafeRelativePath(pathValue) {
    if (typeof pathValue !== "string" || pathValue.trim() === "") return false;
    const trimmed = pathValue.trim();
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(trimmed)) return false;
    if (trimmed.split(/[\\/]/).includes("..")) return false;
    return true;
  }

  // P1.5: Validate full configuration structure and types
  function validateConfig(raw) {
    if (!isPlainObject(raw)) {
      throw new Error("Configuration must be a JSON object.");
    }

    if (!isPlainObject(raw.app)) {
      throw new Error('Configuration error: "app" must be an object.');
    }
    if (typeof raw.app.name !== "string" || raw.app.name.trim() === "") {
      throw new Error('Configuration error: "app.name" must be a non-empty string.');
    }
    if (
      raw.app.mount !== undefined &&
      (typeof raw.app.mount !== "string" || raw.app.mount.trim() === "")
    ) {
      throw new Error('Configuration error: "app.mount" must be a non-empty string.');
    }
    if (typeof raw.app.defaultRoute !== "string" || raw.app.defaultRoute.trim() === "") {
      throw new Error('Configuration error: "app.defaultRoute" must be a non-empty string.');
    }

    if (!isPlainObject(raw.routing)) {
      throw new Error('Configuration error: "routing" must be an object.');
    }
    if (raw.routing.mode !== undefined && raw.routing.mode !== "hash") {
      throw new Error(
        `Unsupported routing.mode "${raw.routing.mode}". NexRouter Basic only supports "hash" mode.`
      );
    }
    if (raw.routing.updateUrl !== undefined && typeof raw.routing.updateUrl !== "boolean") {
      throw new Error('Configuration error: "routing.updateUrl" must be a boolean.');
    }
    if (raw.routing.scrollToTop !== undefined && typeof raw.routing.scrollToTop !== "boolean") {
      throw new Error('Configuration error: "routing.scrollToTop" must be a boolean.');
    }
    if (
      typeof raw.routing.notFoundRoute !== "string" ||
      raw.routing.notFoundRoute.trim() === ""
    ) {
      throw new Error('Configuration error: "routing.notFoundRoute" must be a non-empty string.');
    }

    if (!isPlainObject(raw.source)) {
      throw new Error('Configuration error: "source" must be an object.');
    }
    if (raw.source.adapter !== "static") {
      throw new Error(
        `Unsupported source.adapter "${raw.source.adapter}". NexRouter Basic only supports the "static" adapter.`
      );
    }
    if (!isSafeRelativePath(raw.source.basePath)) {
      throw new Error(
        'Configuration error: "source.basePath" must be a safe relative path string.'
      );
    }
    if (
      raw.source.cache !== undefined &&
      (typeof raw.source.cache !== "string" || raw.source.cache.trim() === "")
    ) {
      throw new Error('Configuration error: "source.cache" must be a non-empty string.');
    }

    if (!isPlainObject(raw.routes)) {
      throw new Error('Configuration error: "routes" must be an object.');
    }

    const routeKeys = Object.keys(raw.routes);
    if (routeKeys.length === 0) {
      throw new Error('Configuration error: "routes" must define at least one route.');
    }

    for (const key of routeKeys) {
      const def = raw.routes[key];
      if (!isPlainObject(def)) {
        throw new Error(`Configuration error: route "${key}" must be an object.`);
      }
      if (!isSafeRelativePath(def.file)) {
        throw new Error(
          `Configuration error: route "${key}.file" must be a safe relative file path.`
        );
      }
      if (typeof def.title !== "string" || def.title.trim() === "") {
        throw new Error(
          `Configuration error: route "${key}.title" must be a non-empty string.`
        );
      }
    }

    return {
      app: {
        name: raw.app.name.trim(),
        mount: (raw.app.mount || "#app").trim(),
        defaultRoute: raw.app.defaultRoute.trim(),
      },
      routing: {
        mode: "hash",
        updateUrl: raw.routing.updateUrl !== undefined ? raw.routing.updateUrl : true,
        scrollToTop: raw.routing.scrollToTop !== undefined ? raw.routing.scrollToTop : true,
        notFoundRoute: raw.routing.notFoundRoute.trim(),
      },
      source: {
        adapter: "static",
        basePath: normalizeBasePath(raw.source.basePath),
        cache: raw.source.cache ? raw.source.cache.trim() : "default",
      },
      routes: raw.routes,
    };
  }

  // Security: Strip active script vectors from dynamically loaded HTML fragments
  function sanitizeHtml(html) {
    if (typeof DOMParser !== "undefined") {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, "text/html");
      const blockedTags = doc.querySelectorAll("script, iframe, object, embed");
      for (const el of blockedTags) {
        el.remove();
      }
      const allElements = doc.body.querySelectorAll("*");
      for (const el of allElements) {
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          const val = attr.value.trim().toLowerCase();
          if (name.startsWith("on")) {
            el.removeAttribute(attr.name);
          } else if (
            (name === "href" || name === "src" || name === "xlink:href") &&
            (val.startsWith("javascript:") || val.startsWith("data:text/html"))
          ) {
            el.removeAttribute(attr.name);
          }
        }
      }
      return doc.body.innerHTML;
    }

    // Fallback sanitization when DOMParser is unavailable
    return html
      .replace(/<\s*(script|iframe|object|embed)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, '$1=$2#$2');
  }

  // Load and validate configuration
  async function loadConfig() {
    const response = await fetch("./nexrouter.json", {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Unable to load NexRouter configuration (HTTP ${response.status}).`);
    }

    const rawConfig = await response.json();

    if (isPlainObject(rawConfig) && isPlainObject(rawConfig.app) && typeof rawConfig.app.mount === "string" && rawConfig.app.mount.trim() !== "") {
      mountSelector = rawConfig.app.mount.trim();
    }

    config = validateConfig(rawConfig);
    mountSelector = config.app.mount;

    app = document.querySelector(mountSelector);

    if (!app) {
      throw new Error(`NexRouter mount element "${mountSelector}" was not found.`);
    }
  }

  // Get route from URL
  function getCurrentRoute() {
    return location.hash.replace("#", "") || config.app.defaultRoute;
  }

  // Render error state and reset currentRoute
  function showError() {
    currentRoute = null;

    const section = document.createElement("section");
    section.className = "error-page";

    const heading = document.createElement("h1");
    heading.textContent = "Something went wrong.";

    const description = document.createElement("p");
    description.textContent = "NexRouter could not load this page.";

    section.append(heading, description);
    app.replaceChildren(section);
  }

  // Load page with cancellation and sequence protection
  async function loadPage(route, push = true) {
    const requestedKey = typeof route === "string" ? route : "";
    const isKnownRoute = hasOwn(config.routes, requestedKey);
    const pageName = isKnownRoute ? requestedKey : config.routing.notFoundRoute;
    const page = hasOwn(config.routes, pageName) ? config.routes[pageName] : null;

    if (!page) {
      showError();
      return;
    }

    // P1.7: Avoid re-fetching and pushing duplicate history when already on this route
    if (currentRoute !== null && pageName === currentRoute) {
      return;
    }

    const seq = ++navigationSeq;

    if (activeController) {
      activeController.abort();
    }

    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    activeController = controller;

    try {
      const targetFile = page.file.trim().replace(/^\/+/, "");
      const fetchOptions = {
        cache: config.source.cache,
      };
      if (controller) {
        fetchOptions.signal = controller.signal;
      }

      const response = await fetch(`${config.source.basePath}${targetFile}`, fetchOptions);

      if (seq !== navigationSeq || (controller && controller.signal.aborted)) {
        return;
      }

      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
      }

      if (response.headers && typeof response.headers.get === "function") {
        const contentType = response.headers.get("content-type");
        if (
          contentType &&
          !contentType.toLowerCase().includes("text/html") &&
          !contentType.toLowerCase().includes("application/xhtml+xml")
        ) {
          throw new Error(`Unexpected Content-Type: ${contentType}`);
        }
      }

      const html = await response.text();

      if (seq !== navigationSeq || (controller && controller.signal.aborted)) {
        return;
      }

      if (!html || html.trim() === "") {
        throw new Error("Received empty HTML response.");
      }

      app.innerHTML = sanitizeHtml(html);

      currentRoute = pageName;

      document.title = `${page.title} | ${config.app.name}`;

      if (push && config.routing.updateUrl) {
        history.pushState({ page: pageName }, "", `#${pageName}`);
      }

      if (config.routing.scrollToTop) {
        window.scrollTo(0, 0);
      }
    } catch (error) {
      if (
        (error && error.name === "AbortError") ||
        seq !== navigationSeq ||
        (controller && controller.signal.aborted)
      ) {
        return;
      }
      console.error("[NexRouter]", error);
      showError();
    } finally {
      if (activeController === controller) {
        activeController = null;
      }
    }
  }

  function attachListeners() {
    clickHandler = (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const link = event.target.closest("[data-nex-link]");

      if (!link) return;

      event.preventDefault();

      loadPage(link.dataset.nexLink);
    };

    popstateHandler = () => {
      loadPage(getCurrentRoute(), false);
    };

    document.addEventListener("click", clickHandler);
    window.addEventListener("popstate", popstateHandler);
  }

  function destroy() {
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
    if (clickHandler && typeof document.removeEventListener === "function") {
      document.removeEventListener("click", clickHandler);
      clickHandler = null;
    }
    if (popstateHandler && typeof window.removeEventListener === "function") {
      window.removeEventListener("popstate", popstateHandler);
      popstateHandler = null;
    }
    currentRoute = null;
    window.__NEXROUTER_INITIALIZED__ = false;
    delete window.NexRouter;
  }

  // Initialize router
  try {
    await loadConfig();

    attachListeners();

    await loadPage(getCurrentRoute(), false);

    window.__NEXROUTER_INITIALIZED__ = true;
    window.NexRouter = {
      navigate: (route) => loadPage(route),

      destroy,

      get currentRoute() {
        return currentRoute;
      },
    };

    console.log("[NexRouter] Initialized successfully.");
  } catch (error) {
    console.error("[NexRouter]", error);

    const root = document.querySelector(mountSelector);

    if (root) {
      root.textContent = "NexRouter initialization failed.";
    }
  }
})();
