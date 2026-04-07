param(
    [string]$ProjectId = "projeto-vida-quest",
    [string]$Region = "southamerica-east1",
    [string]$ServiceName = "vivamais-api",
    [string]$EnvFile = "cloud-run.env.yaml"
)

if (-not (Get-Command gcloud -ErrorAction SilentlyContinue)) {
    Write-Error "gcloud nao encontrado. Instale o Google Cloud CLI antes de executar este script."
    exit 1
}

if (-not (Test-Path $EnvFile)) {
    Write-Error "Arquivo de ambiente '$EnvFile' nao encontrado. Copie cloud-run.env.yaml.example para cloud-run.env.yaml e preencha os valores."
    exit 1
}

gcloud config set project $ProjectId
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}

gcloud run deploy $ServiceName `
    --source . `
    --region $Region `
    --allow-unauthenticated `
    --env-vars-file $EnvFile
