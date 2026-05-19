# Sofia Admin Frontend

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Admin dashboard for [Sofia v2](https://github.com/ADEME), built by **ADEME** (Agence de la transition écologique).
It provides a back-office interface for managing users, organizations, corpora, documents, and ingestion pipelines.

## Tech Stack

| Layer            | Technology                                                        |
|------------------|-------------------------------------------------------------------|
| Framework        | React 19 + TypeScript                                             |
| Build tool       | Vite 7                                                            |
| UI               | DSFR (Design System de l'État Français) + Tailwind CSS            |
| Authentication   | Keycloak (SSO, PKCE)                                              |
| Testing          | Jest + React Testing Library                                      |
| Deployment       | Docker (multi-stage) + Nginx                                      |
| CI/CD            | GitLab CI/CD                                                      |

## Prerequisites

- **Node.js** >= 20
- **npm** >= 9
- A running **Keycloak** instance (see [Authentication](#authentication) below)
- *(optional)* **Docker** for containerized builds

## Getting Started

```bash
# 1. Clone the repository
git clone <repo-url> && cd frontend-admin

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env with your Keycloak and API URLs (see below)

# 4. Start the development server
npm run dev
```

The app will be available at `http://localhost:5173`.

## Environment Variables

Copy `.env.example` to `.env` and fill in the values.
**Never commit real credentials** — the `.env` file is git-ignored.

| Variable                    | Description                                  | Example                                     |
|-----------------------------|----------------------------------------------|---------------------------------------------|
| `VITE_KEYCLOAK_URL`        | Keycloak server auth endpoint                | `https://your-keycloak.example.com/auth/`   |
| `VITE_KEYCLOAK_REALM`      | Keycloak realm name                          | `my-realm`                                  |
| `VITE_KEYCLOAK_CLIENT_ID`  | Keycloak public client ID                    | `my-client`                                 |
| `VITE_API_USERS_BASE_URL`  | Users backend base URL                       | `http://localhost:8002/`                     |
| `VITE_API_BASE_URL`        | Main backend base URL                        | `http://localhost:8001/`                     |

All variables **must** be prefixed with `VITE_` to be exposed to the Vite application.

For production / Docker deployments these values are injected at container startup via a `window.env` object (see [Docker](#docker)).

## Project Structure

```
src/
├── components/           # Reusable UI components
│   ├── organizations/    # Organization management modals
│   └── users/            # User management components (tables, modals, filters)
├── contexts/             # React contexts (Auth, Sidebar)
├── interfaces/           # TypeScript interfaces (Corpus, Document, User, …)
├── lib/                  # Utility functions (dates, emails, ordering)
├── pages/                # Route-level page components
│   ├── auth-callback.tsx # Keycloak callback handler
│   ├── corpus.tsx        # Corpora management
│   ├── documents.tsx     # Document management
│   ├── ingestions.tsx     # Ingestion pipeline dashboard
│   ├── organizations.tsx # Organization management
│   └── users.tsx         # User management
├── services/             # API clients
│   ├── api-client.ts     # Base HTTP client with Keycloak auth
│   ├── keycloak-service.ts # Keycloak authentication service
│   └── *-service.ts      # Domain-specific services
└── test/                 # Unit tests and mocks
```

## Available Scripts

| Command             | Description                        |
|---------------------|------------------------------------|
| `npm run dev`       | Start development server           |
| `npm run build`     | Build for production               |
| `npm run preview`   | Preview production build           |
| `npm run test`      | Run tests in watch mode            |
| `npm run test:ci`   | Run tests (CI, no watch)           |
| `npm run lint`      | Run ESLint                         |

## Authentication

The application uses **Keycloak** for SSO authentication with PKCE:

1. User accesses a protected route
2. If not authenticated, redirected to Keycloak login
3. After login, Keycloak redirects to `/auth/callback`
4. The callback page verifies authentication and redirects to home

All routes except `/auth/callback` require authentication.

**Keycloak client configuration:**

- Access Type: `public`
- Valid Redirect URIs: `http://localhost:5173/auth/callback/*` (dev), `https://your-domain/auth/callback/*` (prod)
- Web Origins: `http://localhost:5173` (dev), `https://your-domain` (prod)
- Standard Flow Enabled: `ON`
- PKCE Code Challenge Method: `S256`

## API Client

The included API client (`src/services/api-client.ts`) automatically handles:

- **Bearer tokens** — injects the Keycloak token on every request
- **Token refresh** — transparently refreshes expired tokens
- **Error handling** — structured `ApiError` class
- **Multi-backend routing** — routes to users or main backend via Nginx proxy

### Backend Routing

Requests are proxied through Nginx (production) or Vite dev server (development) to avoid CORS and mixed-content issues:

- `backend: 'users'` → proxied to `VITE_API_USERS_BASE_URL`
- `backend: 'main'` (default) → proxied to `VITE_API_BASE_URL`

Backend URLs should be base URLs **without** `/api/v2` — the proxy adds it automatically.

## Docker

```bash
# Build
docker build -t sofia-admin-frontend .

# Run
docker run -p 80:80 \
  -e VITE_KEYCLOAK_URL=https://your-keycloak.example.com/auth \
  -e VITE_KEYCLOAK_REALM=your-realm \
  -e VITE_KEYCLOAK_CLIENT_ID=your-client \
  -e VITE_API_USERS_BASE_URL=http://backend-users.example.com \
  -e VITE_API_BASE_URL=http://backend-main.example.com \
  sofia-admin-frontend
```

Environment variables are injected at startup via `docker/env-inject.sh` as a `window.env` object.

### Testing the Docker build locally

```bash
./test-docker.sh         # Quick test — runs container and shows logs
./verify-env-inject.sh   # Detailed verification — checks env injection, permissions, HTTP
```

## Design System

This project uses the [DSFR](https://www.systeme-de-design.gouv.fr/) (Design System de l'État Français).
See `DSFR_GUIDE.md` for detailed usage documentation (colors, components, fonts).

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes
4. Push and open a merge request

Pre-commit hooks run linting automatically — make sure `npm run lint` passes before pushing.

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.

Copyright (c) 2023-present **ADEME** (Agence de la transition écologique).
