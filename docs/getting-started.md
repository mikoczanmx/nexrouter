# Getting Started with NexRouter Basic

## What is NexRouter?

**NexRouter** is a lightweight, configuration-driven Single-Page Application (SPA) routing engine written in vanilla JavaScript with zero external dependencies.

## What is SPA Routing?

In a traditional multi-page website, clicking a link triggers a full browser reload and fetches a complete HTML document for every page.

In an **SPA**, the browser loads one host shell (`index.html`) containing the shared header, footer, and styles. When a user navigates, NexRouter intercepts the link click, fetches only the target HTML fragment (for example, `./pages/missions.html`), injects it into the mount container (`#app`), and updates the URL hash and document title without reloading the page.

## Including NexRouter

Include `nexrouter.js` in your `index.html` with `defer` so the DOM mount element is available when initialization runs:

```html
<script src="./assets/js/nexrouter.js" defer></script>
```

## Required Project Structure

```text
your-project/
├── index.html
├── nexrouter.json
├── assets/
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── nexrouter.js
└── pages/
    ├── home.html
    ├── missions.html
    ├── about.html
    └── 404.html
```

- **`index.html`**: Contains the shared layout and the mount element (default `#app`).
- **`nexrouter.json`**: Placed in the web root alongside `index.html` (fetched as `./nexrouter.json`).
- **`pages/*.html`**: HTML fragments injected into the mount element (not full `<html>`/`<body>` documents).

## Starting a Local Development Server

Because NexRouter loads `nexrouter.json` and HTML fragments via the browser Fetch API, opening `index.html` directly via `file://` will fail due to browser CORS/fetch restrictions.

Start a local static server from the project root:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Creating Your First Route

1. Create an HTML fragment in `pages/contact.html`:

   ```html
   <section class="page-heading">
     <h1>Contact Us</h1>
     <p>Reach out to our team.</p>
   </section>
   ```

2. Register the route in `nexrouter.json`:

   ```json
   "routes": {
     "contact": {
       "file": "contact.html",
       "title": "Contact"
     }
   }
   ```

3. Add a navigation link using `data-nex-link`:

   ```html
   <a href="#contact" data-nex-link="contact">Contact</a>
   ```
