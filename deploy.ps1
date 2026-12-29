param(
  [string]$ProjectId = "project-8e54ff2f-f155-43d1-af4",
  [string]$Region = "asia-south1",
  [string]$ServiceName = "dbc-cinema-wrapped",
  [string]$Repository = "dbc-wrapped-repo"
)

$ErrorActionPreference = "Stop"

$activeAccount = (& gcloud config get-value account).Trim()
if ($activeAccount -ne "prasannavijay32@gmail.com") {
  throw "Active gcloud account must be prasannavijay32@gmail.com (found: $activeAccount)"
}

& gcloud config set project $ProjectId | Out-Null

$tag = Get-Date -Format "yyyyMMdd-HHmmss"
$imageUri = "$Region-docker.pkg.dev/$ProjectId/$Repository/${ServiceName}:$tag"

Write-Host "Building Docker image $imageUri via Cloud Build..." -ForegroundColor Cyan
& gcloud builds submit --tag $imageUri .

Write-Host "Updating and running controlled database migration job (preserving all existing Cloud SQL data)..." -ForegroundColor Cyan
& gcloud run jobs update "$ServiceName-migrate" `
  --image $imageUri `
  --region $Region `
  --command node `
  --args server/dist/scripts/migrate.js
if ($LASTEXITCODE -ne 0) {
  throw "Failed to update migration job $ServiceName-migrate"
}

& gcloud run jobs execute "$ServiceName-migrate" --region $Region --wait
if ($LASTEXITCODE -ne 0) {
  throw "Migration job $ServiceName-migrate failed"
}

Write-Host "Deploying new Cloud Run revision..." -ForegroundColor Cyan
& gcloud run deploy $ServiceName `
  --image $imageUri `
  --region $Region `
  --platform managed `
  --allow-unauthenticated
if ($LASTEXITCODE -ne 0) {
  throw "Cloud Run deploy failed for $ServiceName"
}

Write-Host "Deployment complete. Image: $imageUri" -ForegroundColor Green
