# Production Deployment, Security & Operations Guide

## 1. Environment Configuration
1. Copy `.env.example` to `.env` (never commit `.env`).
2. Set strong values for `SECRET_KEY`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, and `MONGODB_URI`.
3. In production (`DEBUG=False`), `config/settings.py` automatically enables:
   - `SECURE_SSL_REDIRECT=True`
   - `SESSION_COOKIE_SECURE=True` & `CSRF_COOKIE_SECURE=True`
   - `SECURE_HSTS_SECONDS=31536000` & `SECURE_HSTS_INCLUDE_SUBDOMAINS=True`
   - `X_FRAME_OPTIONS="DENY"` & `SECURE_CONTENT_TYPE_NOSNIFF=True`
4. Set `REDIS_URL`, `CELERY_BROKER_URL`, and `CELERY_RESULT_BACKEND` for distributed caching and background workers.

## 2. Docker Deployment
```bash
docker compose config
docker compose build
docker compose up -d
```
- Backend health check: `GET /api/v1/health/` (returns `200 OK` when database and cache are up).
- Frontend runs on port `3000`; backend Gunicorn runs on port `8000` behind an HTTPS reverse proxy (Nginx / Caddy / Cloud Load Balancer).

## 3. Database Backup & Restoration
Run a non-destructive backup & integrity-checked restore verification:
```bash
python scripts/backup_and_restore.py --verify
```
For MongoDB Atlas, enable automated continuous cloud snapshots and verify restore drills into staging before production releases.

## 4. CI/CD & Rollback Procedure
- `.github/workflows/ci.yml` runs on every push/PR to `main`: Django system & migration checks, full Django test suite, Vitest unit/component suite, ESLint, TypeScript `tsc --noEmit`, Next.js production build, and `npm audit`.
- `.github/workflows/deploy.yml` supports manual rollback via `workflow_dispatch` by supplying a previous Git tag or commit SHA in `rollback_ref`.
