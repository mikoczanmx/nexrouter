# NexRouter – SPA Engine

A lightweight, configuration-driven SPA router built with vanilla JavaScript.

## Features

- Client-side navigation
- Dynamic HTML fragment loading
- Hash-based routing
- Browser back/forward navigation
- Shared application layout
- JSON configuration
- No external dependencies
- Static hosting support

## Requirements

A web server is required because NexRouter loads configuration
and HTML fragments using the Fetch API.

No backend runtime is required.

## Running locally

You can use the VS Code Live Server extension.

Alternatively, run:

python -m http.server 8000

Then open:

http://localhost:8000

## Configuration

Edit nexrouter.json to configure routes, page sources
and navigation settings.

## License

NexRouter Basic - Open source GNU v3.

NexRouter Pro (paid & advanced edition) - comming soon.

## NexRouter Pro – Development Roadmap

NexRouter is planned to evolve into a more advanced
SPA engine with extended routing capabilities,
backend integrations and performance optimizations.

### Planned Features

#### Advanced Routing

- Dynamic route parameters
- Query parameter support
- History API routing
- Nested routes and layouts
- Route guards

#### Lifecycle System

- Navigation hooks
- Component initialization
- Component destruction
- Navigation event listeners

#### Backend Integrations

- Static file adapter
- Generic HTTP adapter
- Flask integration
- Custom adapter support
- Examples for popular backend technologies

#### Performance

- Page caching
- Prefetching
- Request cancellation
- Lazy loading
- Navigation transitions

#### Developer Experience

- Extended public API
- Plugin system
- Custom error handling
- Detailed documentation
- Development and production builds
