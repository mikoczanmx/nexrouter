const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { createTestServer, createBrowserEnv } = require("./helpers/test-env");

describe("NexRouter Core – Configuration", () => {
  it("CFG-01: loads valid nexrouter.json and initializes default route", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      assert.ok(env.window.NexRouter, "window.NexRouter should be exposed");
      assert.equal(env.window.NexRouter.currentRoute, "home");
      assert.equal(env.document.title, "Start | ASTRION");
      assert.match(env.mountEl.innerHTML, /ASTRION OBSERVATORY/);
      assert.equal(env.errors.length, 0);
    } finally {
      await server.close();
    }
  });

  it("CFG-02: handles missing configuration file (404) without attaching listeners", async () => {
    const server = await createTestServer({
      "/nexrouter.json": { status: 404, body: "Not Found" },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      assert.equal(env.window.NexRouter, undefined);
      assert.equal(env.mountEl.textContent, "NexRouter initialization failed.");
      assert.ok(env.errors.some((e) => e.includes("Unable to load NexRouter configuration")));
      assert.equal(env.docListeners.get("click"), undefined);
      assert.equal(env.winListeners.get("popstate"), undefined);

      // Clicking a link after failed init must not throw
      const clickResult = env.dispatchDocumentClick("missions");
      assert.equal(clickResult.defaultPrevented, false);
    } finally {
      await server.close();
    }
  });

  it("CFG-03: handles invalid JSON syntax in configuration", async () => {
    const server = await createTestServer({
      "/nexrouter.json": {
        status: 200,
        contentType: "application/json",
        body: "{ invalid json ",
      },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      assert.equal(env.window.NexRouter, undefined);
      assert.equal(env.mountEl.textContent, "NexRouter initialization failed.");
      assert.ok(env.errors.length > 0);
    } finally {
      await server.close();
    }
  });

  it("CFG-04: rejects missing required configuration properties with meaningful message", async () => {
    const server = await createTestServer({
      "/nexrouter.json": {
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ app: { name: "Test", mount: "#app" } }),
      },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      assert.equal(env.window.NexRouter, undefined);
      assert.equal(env.mountEl.textContent, "NexRouter initialization failed.");
      assert.ok(env.errors.some((e) => e.includes("app.defaultRoute")));
    } finally {
      await server.close();
    }
  });

  it("CFG-05: rejects invalid property types (e.g. routes is a string)", async () => {
    const server = await createTestServer({
      "/nexrouter.json": {
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          app: { name: "Test", mount: "#app", defaultRoute: "home" },
          routing: { notFoundRoute: "not-found" },
          source: { adapter: "static", basePath: "./pages/" },
          routes: "not-an-object",
        }),
      },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      assert.equal(env.window.NexRouter, undefined);
      assert.equal(env.mountEl.textContent, "NexRouter initialization failed.");
      assert.ok(env.errors.some((e) => e.includes('"routes" must be an object')));
    } finally {
      await server.close();
    }
  });

  it("CFG-06: missing mount element fails initialization", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl, { hasMountElement: false });
      await env.initRouter();

      assert.equal(env.window.NexRouter, undefined);
      assert.ok(env.errors.some((e) => e.includes("mount element")));
    } finally {
      await server.close();
    }
  });

  it("CFG-07: rejects unsupported adapter configuration", async () => {
    const server = await createTestServer({
      "/nexrouter.json": {
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          app: { name: "Test", mount: "#app", defaultRoute: "home" },
          routing: { notFoundRoute: "not-found" },
          source: { adapter: "http", basePath: "./pages/" },
          routes: { home: { file: "home.html", title: "Home" } },
        }),
      },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      assert.equal(env.window.NexRouter, undefined);
      assert.equal(env.mountEl.textContent, "NexRouter initialization failed.");
      assert.ok(env.errors.some((e) => e.includes('only supports the "static" adapter')));
    } finally {
      await server.close();
    }
  });

  it("CFG-08: rejects unsupported routing.mode ('history')", async () => {
    const server = await createTestServer({
      "/nexrouter.json": {
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          app: { name: "Test", mount: "#app", defaultRoute: "home" },
          routing: { mode: "history", notFoundRoute: "not-found" },
          source: { adapter: "static", basePath: "./pages/" },
          routes: { home: { file: "home.html", title: "Home" } },
        }),
      },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      assert.equal(env.window.NexRouter, undefined);
      assert.ok(env.errors.some((e) => e.includes('only supports "hash" mode')));
    } finally {
      await server.close();
    }
  });

  it("CFG-09: normalizes basePath without trailing slash", async () => {
    const server = await createTestServer({
      "/nexrouter.json": {
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          app: { name: "Test", mount: "#app", defaultRoute: "home" },
          routing: { mode: "hash", notFoundRoute: "not-found" },
          source: { adapter: "static", basePath: "./pages" },
          routes: {
            home: { file: "/home.html", title: "Home" },
          },
        }),
      },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      assert.equal(env.window.NexRouter.currentRoute, "home");
      assert.match(env.mountEl.innerHTML, /ASTRION OBSERVATORY/);
    } finally {
      await server.close();
    }
  });

  it("CFG-10: respects configured custom mount element (including error fallback)", async () => {
    const server = await createTestServer({
      "/nexrouter.json": {
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          app: { name: "Custom", mount: "#custom-root", defaultRoute: "home" },
          routing: { mode: "hash", notFoundRoute: "not-found" },
          source: { adapter: "static", basePath: "./pages/" },
          routes: { home: { file: "home.html", title: "Home" } },
        }),
      },
    });
    try {
      const env = createBrowserEnv(server.baseUrl, { mountSelector: "#custom-root" });
      await env.initRouter();

      assert.equal(env.window.NexRouter.currentRoute, "home");
      assert.match(env.mountEl.innerHTML, /ASTRION OBSERVATORY/);
    } finally {
      await server.close();
    }
  });

  it("CFG-11: rejects unsafe path traversal in route file or basePath", async () => {
    const server = await createTestServer({
      "/nexrouter.json": {
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          app: { name: "Test", mount: "#app", defaultRoute: "home" },
          routing: { mode: "hash", notFoundRoute: "not-found" },
          source: { adapter: "static", basePath: "./pages/" },
          routes: {
            home: { file: "../secret.html", title: "Home" },
          },
        }),
      },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      assert.equal(env.window.NexRouter, undefined);
      assert.ok(env.errors.some((e) => e.includes("safe relative file path")));
    } finally {
      await server.close();
    }
  });

  it("CFG-12: history routing mode execution", { skip: "NOT IMPLEMENTED: NexRouter Pro feature" }, () => {});
});

describe("NexRouter Core – Routing", () => {
  it("RTE-01: loads default route when hash is empty without pushing history", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl, { initialHash: "" });
      await env.initRouter();

      assert.equal(env.window.NexRouter.currentRoute, "home");
      assert.equal(env.history.length, 1);
      assert.equal(env.location.hash, "");
    } finally {
      await server.close();
    }
  });

  it("RTE-02: navigates between pages via [data-nex-link] click and NexRouter.navigate", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      const clickResult = env.dispatchDocumentClick("missions");
      assert.equal(clickResult.defaultPrevented, true);
      await new Promise((r) => setTimeout(r, 30));

      assert.equal(env.window.NexRouter.currentRoute, "missions");
      assert.equal(env.document.title, "Missions | ASTRION");
      assert.equal(env.location.hash, "#missions");
      assert.match(env.mountEl.innerHTML, /Research Missions/);
      assert.equal(env.scrollCalls.length, 2);

      await env.window.NexRouter.navigate("about");
      assert.equal(env.window.NexRouter.currentRoute, "about");
      assert.equal(env.document.title, "About us | ASTRION");
      assert.equal(env.location.hash, "#about");
      assert.match(env.mountEl.innerHTML, /ABOUT ASTRION/);
    } finally {
      await server.close();
    }
  });

  it("RTE-03: renders 404 route when navigating to a non-existent route", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      await env.window.NexRouter.navigate("does-not-exist");

      assert.equal(env.window.NexRouter.currentRoute, "not-found");
      assert.equal(env.document.title, "Not Found | ASTRION");
      assert.equal(env.location.hash, "#not-found");
      assert.match(env.mountEl.innerHTML, /Lost in space/);
    } finally {
      await server.close();
    }
  });

  it("RTE-03b: prototype-related route names ('toString', 'constructor', 'valueOf') resolve to 404", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      for (const protoKey of ["toString", "constructor", "valueOf"]) {
        await env.window.NexRouter.navigate("home");
        await env.window.NexRouter.navigate(protoKey);

        assert.equal(env.window.NexRouter.currentRoute, "not-found");
        assert.match(env.mountEl.innerHTML, /Lost in space/);
      }
    } finally {
      await server.close();
    }
  });

  it("RTE-04: supports browser back and forward via popstate", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      await env.window.NexRouter.navigate("missions");
      await env.window.NexRouter.navigate("about");
      assert.equal(env.window.NexRouter.currentRoute, "about");

      env.history.back();
      await new Promise((r) => setTimeout(r, 30));
      assert.equal(env.window.NexRouter.currentRoute, "missions");
      assert.match(env.mountEl.innerHTML, /Research Missions/);

      env.history.forward();
      await new Promise((r) => setTimeout(r, 30));
      assert.equal(env.window.NexRouter.currentRoute, "about");
      assert.match(env.mountEl.innerHTML, /ABOUT ASTRION/);
    } finally {
      await server.close();
    }
  });

  it("RTE-05 & RTE-06: directly opening or refreshing on a route URL (#missions)", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl, { initialHash: "#missions" });
      await env.initRouter();

      assert.equal(env.window.NexRouter.currentRoute, "missions");
      assert.equal(env.document.title, "Missions | ASTRION");
      assert.match(env.mountEl.innerHTML, /Research Missions/);
    } finally {
      await server.close();
    }
  });

  it("RTE-07: same-route navigation does not re-fetch or push duplicate history", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      await env.window.NexRouter.navigate("home");
      assert.equal(env.history.length, 1);
      assert.equal(
        server.requests.filter((r) => r === "/pages/home.html").length,
        1
      );
    } finally {
      await server.close();
    }
  });

  it("RTE-07b: modifier clicks and middle-clicks are not intercepted", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      for (const mods of [
        { ctrlKey: true },
        { metaKey: true },
        { shiftKey: true },
        { altKey: true },
        { button: 1 },
      ]) {
        const res = env.dispatchDocumentClick("missions", mods);
        assert.equal(res.defaultPrevented, false);
      }

      await new Promise((r) => setTimeout(r, 20));
      assert.equal(env.window.NexRouter.currentRoute, "home");
    } finally {
      await server.close();
    }
  });

  it("RTE-08: dynamic route parameters", { skip: "NOT IMPLEMENTED: static route map only" }, () => {});
  it("RTE-09: query parameters", { skip: "NOT IMPLEMENTED: no query parsing" }, () => {});
  it("RTE-10: route guards and lifecycle hooks", { skip: "NOT IMPLEMENTED: Pro roadmap feature" }, () => {});
});

describe("NexRouter Core – HTML Loading & Security", () => {
  it("HTM-01: loads HTML fragment and injects into mount element", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();
      assert.match(env.mountEl.innerHTML, /KEPLER-186F/);
    } finally {
      await server.close();
    }
  });

  it("HTM-02: renders error fallback on HTTP 404 and resets currentRoute to null", async () => {
    const server = await createTestServer({
      "/pages/missions.html": { status: 404, body: "Missing" },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      await env.window.NexRouter.navigate("missions");
      assert.equal(env.window.NexRouter.currentRoute, null);
      assert.equal(env.mountEl.children[0]?.className, "error-page");
      assert.equal(env.mountEl.children[0]?.children[0]?.textContent, "Something went wrong.");
      assert.ok(env.errors.some((e) => e.includes("HTTP error: 404")));
    } finally {
      await server.close();
    }
  });

  it("HTM-03: renders error fallback on network failure and resets currentRoute", async () => {
    const server = await createTestServer();
    try {
      let failNext = false;
      const env = createBrowserEnv(server.baseUrl, {
        fetchOverride: async (input, init) => {
          if (failNext) {
            throw new TypeError("Failed to fetch");
          }
          const resolved = new URL(input, `${server.baseUrl}/`).toString();
          return fetch(resolved, init);
        },
      });
      await env.initRouter();

      failNext = true;
      await env.window.NexRouter.navigate("about");

      assert.equal(env.window.NexRouter.currentRoute, null);
      assert.equal(env.mountEl.children[0]?.className, "error-page");
      assert.ok(env.errors.some((e) => e.includes("Failed to fetch")));
    } finally {
      await server.close();
    }
  });

  it("HTM-04: empty HTML response triggers error state instead of clearing page", async () => {
    const server = await createTestServer({
      "/pages/about.html": { status: 200, body: "   \n  " },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      await env.window.NexRouter.navigate("about");
      assert.equal(env.window.NexRouter.currentRoute, null);
      assert.equal(env.mountEl.children[0]?.className, "error-page");
      assert.ok(env.errors.some((e) => e.includes("empty HTML response")));
    } finally {
      await server.close();
    }
  });

  it("HTM-05: unexpected Content-Type (application/json) triggers error state", async () => {
    const server = await createTestServer({
      "/pages/about.html": {
        status: 200,
        contentType: "application/json",
        body: '{"unexpected":true}',
      },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      await env.window.NexRouter.navigate("about");
      assert.equal(env.window.NexRouter.currentRoute, null);
      assert.equal(env.mountEl.children[0]?.className, "error-page");
      assert.ok(env.errors.some((e) => e.includes("Unexpected Content-Type")));
    } finally {
      await server.close();
    }
  });

  it("SEC-01: sanitizes script tags, inline event handlers, and javascript: URLs", async () => {
    const server = await createTestServer({
      "/pages/about.html": {
        status: 200,
        body: '<section><h1>About</h1><script>alert(1)</script><img src="x" onerror="alert(2)"><a href="javascript:alert(3)">Bad</a></section>',
      },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      await env.window.NexRouter.navigate("about");
      assert.doesNotMatch(env.mountEl.innerHTML, /<script/i);
      assert.doesNotMatch(env.mountEl.innerHTML, /onerror=/i);
      assert.doesNotMatch(env.mountEl.innerHTML, /javascript:/i);
      assert.match(env.mountEl.innerHTML, /<h1>About<\/h1>/);
    } finally {
      await server.close();
    }
  });
});

describe("NexRouter Core – Stability & Lifecycle", () => {
  it("STB-01: handles multiple consecutive navigations cleanly", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      await env.window.NexRouter.navigate("missions");
      await env.window.NexRouter.navigate("about");
      await env.window.NexRouter.navigate("home");
      await env.window.NexRouter.navigate("missions");

      assert.equal(env.window.NexRouter.currentRoute, "missions");
      assert.equal(env.history.length, 5);
      assert.equal(env.errors.length, 0);
    } finally {
      await server.close();
    }
  });

  it("STB-02: rapid navigation cancels stale requests and preserves latest route", async () => {
    const server = await createTestServer({
      "/pages/missions.html": {
        status: 200,
        delayMs: 80,
        body: "<h1>Slow Missions</h1>",
      },
      "/pages/about.html": {
        status: 200,
        delayMs: 5,
        body: "<h1>Fast About</h1>",
      },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      const p1 = env.window.NexRouter.navigate("missions");
      const p2 = env.window.NexRouter.navigate("about");
      await Promise.all([p1, p2]);

      assert.equal(env.window.NexRouter.currentRoute, "about");
      assert.equal(env.document.title, "About us | ASTRION");
      assert.equal(env.location.hash, "#about");
      assert.equal(env.mountEl.innerHTML, "<h1>Fast About</h1>");
      assert.equal(env.errors.length, 0);
    } finally {
      await server.close();
    }
  });

  it("STB-03: duplicate initialization is prevented and does not duplicate listeners", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();
      await env.initRouter();

      assert.equal(env.docListeners.get("click").length, 1);
      assert.equal(env.winListeners.get("popstate").length, 1);
      assert.ok(env.warnings.some((w) => w.includes("Already initialized")));
    } finally {
      await server.close();
    }
  });

  it("STB-04: recovers cleanly when navigating after a failed request (including retrying same failed route)", async () => {
    let failMissions = true;
    const server = await createTestServer({
      "/pages/missions.html": () =>
        failMissions
          ? { status: 500, body: "Server Error" }
          : { status: 200, body: "<h1>Missions Recovered</h1>" },
    });
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      await env.window.NexRouter.navigate("missions");
      assert.equal(env.window.NexRouter.currentRoute, null);
      assert.equal(env.mountEl.children[0]?.className, "error-page");

      failMissions = false;
      await env.window.NexRouter.navigate("missions");
      assert.equal(env.window.NexRouter.currentRoute, "missions");
      assert.equal(env.mountEl.innerHTML, "<h1>Missions Recovered</h1>");
    } finally {
      await server.close();
    }
  });

  it("STB-05: destroy() removes global listeners and cleans up window.NexRouter", async () => {
    const server = await createTestServer();
    try {
      const env = createBrowserEnv(server.baseUrl);
      await env.initRouter();

      assert.equal(env.docListeners.get("click").length, 1);
      assert.equal(env.winListeners.get("popstate").length, 1);

      env.window.NexRouter.destroy();

      assert.equal(env.window.NexRouter, undefined);
      assert.equal(env.docListeners.get("click").length, 0);
      assert.equal(env.winListeners.get("popstate").length, 0);
    } finally {
      await server.close();
    }
  });
});
