(async function () {
  let config;
  let app;
  let currentRoute = null;

  // Load configuration
  async function loadConfig() {
    const response = await fetch("./nexrouter.json", {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Unable to load NexRouter configuration.");
    }

    config = await response.json();

    if (config.source.adapter !== "static") {
      throw new Error("This demo currently supports only the static adapter.");
    }

    app = document.querySelector(config.app.mount || "#app");

    if (!app) {
      throw new Error("NexRouter mount element was not found.");
    }
  }

  // Get route from URL
  function getCurrentRoute() {
    return location.hash.replace("#", "") || config.app.defaultRoute;
  }

  // Render error
  function showError() {
    const section = document.createElement("section");
    section.className = "error-page";

    const heading = document.createElement("h1");
    heading.textContent = "Something went wrong.";

    const description = document.createElement("p");
    description.textContent = "NexRouter could not load this page.";

    section.append(heading, description);
    app.replaceChildren(section);
  }

  // Load page
  async function loadPage(route, push = true) {
    const requestedPage = config.routes[route];

    const pageName = requestedPage ? route : config.routing.notFoundRoute;

    const page = config.routes[pageName];

    if (!page) {
      showError();
      return;
    }

    try {
      const response = await fetch(`${config.source.basePath}${page.file}`, {
        cache: config.source.cache || "default",
      });

      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
      }

      const html = await response.text();

      app.innerHTML = html;

      currentRoute = pageName;

      document.title = `${page.title} | ${config.app.name}`;

      if (push && config.routing.updateUrl) {
        history.pushState({ page: pageName }, "", `#${pageName}`);
      }

      if (config.routing.scrollToTop) {
        window.scrollTo(0, 0);
      }
    } catch (error) {
      console.error("[NexRouter]", error);
      showError();
    }
  }

  // Navigation handler
  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-nex-link]");

    if (!link) return;

    event.preventDefault();

    loadPage(link.dataset.nexLink);
  });

  // Browser back / forward
  window.addEventListener("popstate", () => {
    loadPage(getCurrentRoute(), false);
  });

  // Initialize router
  try {
    await loadConfig();

    await loadPage(getCurrentRoute(), false);

    window.NexRouter = {
      navigate: (route) => loadPage(route),

      get currentRoute() {
        return currentRoute;
      },
    };

    console.log("[NexRouter] Initialized successfully.");
  } catch (error) {
    console.error("[NexRouter]", error);

    const root = document.querySelector("#app");

    if (root) {
      root.textContent = "NexRouter initialization failed.";
    }
  }
})();
