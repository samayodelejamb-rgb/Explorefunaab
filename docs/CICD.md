# Explore FUNAAB CI/CD Architecture

## Overview

Explore FUNAAB runs automated checks in GitHub Actions and automated Git-push deployments across Vercel (frontend) and Render (backend), backed by Neon Lakebase Postgres branches (`dev` and `production`).

```text
Push / Pull Request -> GitHub Actions CI (.github/workflows/ci.yml)
                         ├── Frontend Lint & Build (`npm ci`, `npm run lint`, `npm run build`)
                         └── Backend Checks & Tests (`manage.py check`, `makemigrations --check`, `manage.py test`, `seed_funaab` smoke run)

Merge / Push to main ──┬──► Vercel Git Integration (`explorefunaab`) ──► https://explorefunaab.vercel.app
                       └──► Render Blueprint (`render.yaml`)         ──► https://explore-funaab-api.onrender.com
```

## Components

### 1. GitHub Actions CI (`.github/workflows/ci.yml`)
- **Triggers**: `push` to `main`, `pull_request` to `main`, and manual `workflow_dispatch`.
- **Frontend job**: Pins Node `22`, restores npm cache, runs `npm ci`, `npm run lint`, and `npm run build` with deterministic CI build env placeholders.
- **Backend job**: Pins Python `3.12` (matching `render.yaml`), runs Django `check`, `makemigrations --check --dry-run`, the full unit/API test suite against in-memory SQLite, and a fresh SQLite `migrate` + `seed_funaab` smoke test.

### 2. Frontend CD (Vercel)
- Connected to `samayodelejamb-rgb/Explorefunaab` via Vercel Git Integration (`vercel git connect`).
- Pull requests / feature branches automatically generate Vercel Preview Deployments.
- Pushes to `main` build and alias to `https://explorefunaab.vercel.app`.
- **Recommended dashboard gate**: In Vercel Dashboard -> Project Settings -> **Build and Deployment -> Deployment Checks**, enable Vercel's native `lint` check and/or add `Frontend Lint & Build` and `Backend Checks & Tests` from GitHub so production domain assignment waits for CI to pass.
- **Emergency rollback**: `npx vercel rollback <deployment-url-or-id>` (note that rollback pauses domain auto-assignment until the next `vercel promote`).

### 3. Backend CD (Render)
- Configured in `render.yaml` (`rootDir: backend`, `explore-funaab-api`):
  - **Build**: `pip install -r requirements.txt && python manage.py collectstatic --noinput`
  - **Release / Start**: `python manage.py migrate --noinput && gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 2 --timeout 120`
  - **Health Gate**: `/api/v1/health/`

### 4. Neon Database Operations
- Branch config in `.neon` targets `dev` locally (`broad-scene-60212851`).
- Schema migrations (`makemigrations`, `migrate`) automatically route through `DIRECT_DATABASE_URL` in `backend/config/settings/base.py`, while runtime queries and seeding use pooled `DATABASE_URL`.
- When introducing catalog/seed changes via `seed_funaab`, run `python manage.py seed_funaab --marketplace-only` (or full `seed_funaab`) against `dev` and `production` Neon branches explicitly.
