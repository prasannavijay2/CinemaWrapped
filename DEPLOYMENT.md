# DBC Cinema Wrapped 2026 — Production Deployment & Operations Guide

## 1. Architecture Overview
- **Single Cloud Run Service (`dbc-cinema-wrapped`)** in `asia-south1` (Mumbai, India) serving both the React 19 production bundle and Express.js API on port `8080`.
- **Database (`dbc-cinema-db`):** Google Cloud SQL for PostgreSQL (`dbc_wrapped` database, `dbc_app` user) accessed over Cloud SQL Unix socket (`/cloudsql/<CONNECTION_NAME>`), `DB_POOL_MAX=5` per container instance.
- **Secrets (`Secret Manager`):** `TMDB_API_KEY`, `DATABASE_URL` / `PGPASSWORD`, `SESSION_SECRET`, `ADMIN_SYNC_SECRET` injected at runtime.
- **Container Registry (`Artifact Registry`):** `asia-south1-docker.pkg.dev/<PROJECT_ID>/dbc-wrapped-repo`.
- **Custom Domain:** `https://wrapped.deepbreathecinema.online` (and `/admin` console).

## 2. Deployment Ownership Guardrail
- Deployment GCP Account: `prasannavijay32@gmail.com`
- Always verify before running GCP commands:
  ```powershell
  gcloud config get-value account   # Must output prasannavijay32@gmail.com
  gcloud config get-value project
  ```

## 3. Initial Setup & Controlled Migrations
- Schema migrations (`server/src/database/migrations.ts`) are versioned in `schema_migrations` and executed via a dedicated Cloud Run Job (`npm run db:migrate --workspace=server`), never blindly on every container boot.
- Initial administrator (`prasannavijay32@gmail.com`) is created once via `npm run admin:bootstrap --workspace=server` using scrypt hashing (`N=16384`).

## 4. Safe Redeployment (Zero Data Loss)
Run the included PowerShell script:
```powershell
.\deploy.ps1 -ProjectId "<PROJECT_ID>"
```
This builds a uniquely tagged image in Artifact Registry, runs the idempotent migration job without touching existing Cloud SQL tables or analytics rows, and rolls out a new Cloud Run revision.

## 5. Rollback Procedure
List revisions and shift 100% traffic back to a prior healthy revision:
```powershell
gcloud run revisions list --service dbc-cinema-wrapped --region asia-south1
gcloud run services update-traffic dbc-cinema-wrapped --region asia-south1 --to-revisions <PREVIOUS_REVISION>=100
```

## 6. Cloud SQL Backups & Restoration
- Automated daily backups are enabled on `dbc-cinema-db`.
- List backups:
  ```powershell
  gcloud sql backups list --instance=dbc-cinema-db
  ```
- Restore a backup into the instance (or a clone):
  ```powershell
  gcloud sql backups restore <BACKUP_ID> --restore-instance=dbc-cinema-db
  ```

## 7. Post-Campaign Cost Reduction
After the 2026 campaign wraps:
1. Export final CSV reports from `/admin/reports`.
2. Take an on-demand Cloud SQL backup (`gcloud sql backups create --instance=dbc-cinema-db`).
3. Stop Cloud SQL (`gcloud sql instances patch dbc-cinema-db --activation-policy=NEVER`) to stop compute billing while retaining storage, or delete unused resources if archiving.
