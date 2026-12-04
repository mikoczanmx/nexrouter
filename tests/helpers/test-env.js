const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT_DIR = path.resolve(__dirname, "..", "..");
const NEXROUTER_SRC = fs.readFileSync(
  path.join(ROOT_DIR, "assets", "js", "nexrouter.js"),
  "utf8"
);

/**
 * Creates a local HTTP server that serves real project files by default
 * and allows per-test route overrides (status, body, delayMs, headers).
 */
async function createTestServer(overrides = {}) {
  const requests = [];

  const server = http.createServer(async (req, res) => {
    const reqPath = (req.url || "/").split("?")[0];
    requests.push(reqPath);

    const override = overrides[reqPath];
    if (override) {
      const result =
        typeof override === "function" ? await override(req) : override;

      if (result.delayMs) {
        await new Promise((r) => setTimeout(r, result.delayMs));
      }

      res.writeHead(result.status ?? 200, {
        "Content-Type": result.contentType ?? "text/html; charset=utf-8",
        ...(result.headers || {}),
      });
      res.end(result.body ?? "");
      return;
    }

    const safeRel = reqPath.replace(/^\/+/, "");
    const filePath = path.join(ROOT_DIR, safeRel);

    if (!filePath.startsWith(ROOT_DIR) || !fs.existsSync(filePath)) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not Found");
      return;
    }

    const ext = path.extname(filePath);
    const contentType =
      ext === ".json"
        ? "application/json; charset=utf-8"
        : "text/html; charset=utf-8";

    res.writeHead(200, { "Content-Type": contentType });
    res.end(fs.readFileSync(filePath, "utf8"));
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    requests,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

/**
 * Minimal DOM element mock supporting the APIs used by NexRouter.
 */
class MockElement {
  constructor(tagName = "div", id = "") {
    this.tagName = tagName.toUpperCase();
    this.id = id;
    this.className = "";
    this.children = [];
    this._innerHTML = "";
    this._textContent = "";
    this.dataset = {};
  }

  get innerHTML() {
    return this._innerHTML;
  }

  set innerHTML(val) {
    this._innerHTML = String(val);
    this._textContent = this._innerHTML.replace(/<[^>]*>/g, "");
    this.children = [];
  }

  get textContent() {
    if (this.children.length > 0) {
      return this.children.map((c) => c.textContent).join("");
    }
    return this._textContent;
  }

  set textContent(val) {
    this._textContent = String(val);
    this._innerHTML = "";
    this.children = [];
  }

  append(...nodes) {
    this.children.push(...nodes);
  }

  replaceChildren(...nodes) {
    this.children = [...nodes];
    this._innerHTML = "";
    this._textContent = "";
  }

  closest(selector) {
    if (selector === "[data-nex-link]" && this.dataset.nexLink !== undefined) {
      return this;
    }
    return null;
  }
}

/**
 * Creates an isolated browser-like VM environment wired to the given baseUrl.
 */
function createBrowserEnv(baseUrl, options = {}) {
  const {
    initialHash = "",
    mountSelector = "#app",
    hasMountElement = true,
    fetchOverride = null,
  } = options;

  const docListeners = new Map();
  const winListeners = new Map();
  const scrollCalls = [];
  const logs = [];
  const warnings = [];
  const errors = [];

  const mountEl = hasMountElement
    ? new MockElement("main", mountSelector.replace(/^#/, ""))
    : null;

  const historyEntries = [{ state: null, url: initialHash || "" }];
  let historyIndex = 0;

  const location = {
    hash: initialHash,
  };

  const history = {
    get length() {
      return historyEntries.length;
    },
    get entries() {
      return [...historyEntries];
    },
    pushState(state, _title, url) {
      historyEntries.splice(historyIndex + 1);
      historyEntries.push({ state, url });
      historyIndex = historyEntries.length - 1;
      if (typeof url === "string" && url.startsWith("#")) {
        location.hash = url;
      }
    },
    back() {
      if (historyIndex <= 0) return false;
      historyIndex -= 1;
      const entry = historyEntries[historyIndex];
      location.hash = entry.url.startsWith("#") ? entry.url : "";
      dispatchWindowEvent("popstate", { state: entry.state });
      return true;
    },
    forward() {
      if (historyIndex >= historyEntries.length - 1) return false;
      historyIndex += 1;
      const entry = historyEntries[historyIndex];
      location.hash = entry.url.startsWith("#") ? entry.url : "";
      dispatchWindowEvent("popstate", { state: entry.state });
      return true;
    },
  };

  function dispatchWindowEvent(type, event = {}) {
    const handlers = winListeners.get(type) || [];
    return handlers.map((fn) => fn(event));
  }

  function dispatchDocumentClick(nexLinkValue, eventOverrides = {}) {
    const link = new MockElement("a");
    link.dataset.nexLink = nexLinkValue;
    let defaultPrevented = false;
    const event = {
      target: link,
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      ...eventOverrides,
      defaultPrevented: false,
      preventDefault() {
        defaultPrevented = true;
        this.defaultPrevented = true;
      },
    };
    const handlers = docListeners.get("click") || [];
    const results = handlers.map((fn) => fn(event));
    return { defaultPrevented, results };
  }

  const document = {
    title: "ASTRION",
    querySelector(selector) {
      if (hasMountElement && selector === mountSelector) {
        return mountEl;
      }
      return null;
    },
    createElement(tag) {
      return new MockElement(tag);
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const list = docListeners.get(type);
      if (list) {
        docListeners.set(
          type,
          list.filter((item) => item !== fn)
        );
      }
    },
  };

  const windowObj = {
    document,
    location,
    history,
    scrollTo(x, y) {
      scrollCalls.push({ x, y });
    },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const list = winListeners.get(type);
      if (list) {
        winListeners.set(
          type,
          list.filter((item) => item !== fn)
        );
      }
    },
  };

  const wrappedFetch = async (input, init) => {
    if (fetchOverride) {
      return fetchOverride(input, init);
    }
    const resolved = new URL(input, `${baseUrl}/`).toString();
    return fetch(resolved, init);
  };

  const context = {
    window: windowObj,
    document,
    location,
    history,
    fetch: wrappedFetch,
    console: {
      log: (...args) => logs.push(args.join(" ")),
      warn: (...args) => warnings.push(args.join(" ")),
      error: (...args) => errors.push(args.join(" ")),
    },
    AbortController,
    Error,
    TypeError,
    SyntaxError,
    Promise,
    setTimeout,
    clearTimeout,
  };
  windowObj.window = windowObj;

  const vmContext = vm.createContext(context);

  async function initRouter() {
    await vm.runInContext(NEXROUTER_SRC, vmContext);
  }

  return {
    window: windowObj,
    document,
    location,
    history,
    mountEl,
    scrollCalls,
    logs,
    warnings,
    errors,
    docListeners,
    winListeners,
    dispatchDocumentClick,
    dispatchWindowEvent,
    initRouter,
  };
}

module.exports = {
  createTestServer,
  createBrowserEnv,
  MockElement,
};
