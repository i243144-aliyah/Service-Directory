param(
  [string]$EnvFile = (Join-Path $PSScriptRoot '..\.env')
)

$ErrorActionPreference = 'Stop'

function Read-EnvFile {
  param([Parameter(Mandatory = $true)][string]$Path)

  if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) {
    throw "Environment file not found: $Path"
  }

  $values = @{}
  foreach ($line in Get-Content -LiteralPath $Path) {
    if ($line -match '^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') {
      $key = $Matches[1]
      $value = $Matches[2]

      if ($value.Length -ge 2) {
        $first = $value[0]
        $last = $value[$value.Length - 1]
        if (($first -eq '"' -and $last -eq '"') -or ($first -eq "'" -and $last -eq "'")) {
          $value = $value.Substring(1, $value.Length - 2)
          if ($first -eq "'") { $value = $value.Replace("''", "'") }
        }
      }

      $values[$key] = $value
    }
  }

  return $values
}

$config = Read-EnvFile -Path (Resolve-Path -LiteralPath $EnvFile).Path
$requiredKeys = @(
  'SUPABASE_BACKUP_HOST',
  'SUPABASE_BACKUP_PORT',
  'SUPABASE_BACKUP_DATABASE',
  'SUPABASE_BACKUP_USER',
  'SUPABASE_BACKUP_PASSWORD'
)
$missingKeys = @($requiredKeys | Where-Object { [string]::IsNullOrWhiteSpace($config[$_]) })
if ($missingKeys.Count -gt 0) {
  throw "Set these values in .env before running the backup: $($missingKeys -join ', ')"
}

$pgDumpCommand = if (-not [string]::IsNullOrWhiteSpace($config['PG_DUMP_PATH'])) {
  $config['PG_DUMP_PATH']
} else {
  (Get-Command 'pg_dump' -ErrorAction Stop).Source
}

if (-not (Test-Path -LiteralPath $pgDumpCommand -PathType Leaf)) {
  throw "pg_dump executable not found: $pgDumpCommand"
}

$pgRestoreCommand = Join-Path (Split-Path -Parent $pgDumpCommand) 'pg_restore.exe'
if (-not (Test-Path -LiteralPath $pgRestoreCommand -PathType Leaf)) {
  $pgRestoreCommand = (Get-Command 'pg_restore' -ErrorAction Stop).Source
}

$backupDirectory = if (-not [string]::IsNullOrWhiteSpace($config['SUPABASE_BACKUP_DIR'])) {
  [Environment]::ExpandEnvironmentVariables($config['SUPABASE_BACKUP_DIR'])
} else {
  Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'ServiceDirectoryBackups'
}
New-Item -ItemType Directory -Path $backupDirectory -Force | Out-Null

$schema = if ([string]::IsNullOrWhiteSpace($config['SUPABASE_BACKUP_SCHEMA'])) {
  'public'
} else {
  $config['SUPABASE_BACKUP_SCHEMA']
}
$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$backupFile = Join-Path $backupDirectory "service-directory_$timestamp.dump"
$partialFile = "$backupFile.partial"

$previousPassword = $env:PGPASSWORD
try {
  $env:PGPASSWORD = $config['SUPABASE_BACKUP_PASSWORD']
  $env:PGSSLMODE = 'require'

  $dumpArguments = @(
    '--host', $config['SUPABASE_BACKUP_HOST'],
    '--port', $config['SUPABASE_BACKUP_PORT'],
    '--username', $config['SUPABASE_BACKUP_USER'],
    '--dbname', $config['SUPABASE_BACKUP_DATABASE'],
    '--schema', $schema,
    '--format', 'custom',
    '--file', $partialFile,
    '--no-password'
  )

  & $pgDumpCommand @dumpArguments
  if ($LASTEXITCODE -ne 0) {
    throw "pg_dump failed with exit code $LASTEXITCODE. No verified backup was created."
  }

  & $pgRestoreCommand '--list' $partialFile | Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw "pg_restore could not read the generated archive (exit code $LASTEXITCODE)."
  }

  Move-Item -LiteralPath $partialFile -Destination $backupFile
  $fileInfo = Get-Item -LiteralPath $backupFile
  if ($fileInfo.Length -le 0) {
    Remove-Item -LiteralPath $backupFile -Force
    throw 'The generated backup file is empty.'
  }

  Write-Host 'Backup created and archive verification passed.' -ForegroundColor Green
  Write-Host "File: $($fileInfo.FullName)"
  Write-Host "Size: $($fileInfo.Length) bytes"
} catch {
  if (Test-Path -LiteralPath $partialFile) {
    Remove-Item -LiteralPath $partialFile -Force
  }
  throw
} finally {
  if ($null -eq $previousPassword) {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  } else {
    $env:PGPASSWORD = $previousPassword
  }
  Remove-Item Env:PGSSLMODE -ErrorAction SilentlyContinue
}
