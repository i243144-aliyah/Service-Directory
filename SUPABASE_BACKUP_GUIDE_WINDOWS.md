# Supabase Backup and Prisma Migration (Windows)

This is the repeatable workflow for this project. It uses the PowerShell backup script at `scripts/backup-supabase.ps1`; it does not require Docker or virtualization.

The backup script reads the PostgreSQL password from the root `.env`, writes a timestamped custom-format backup outside the repository, and verifies the archive with `pg_restore`. It does not change the database.

## One-time PostgreSQL tools setup

The required PostgreSQL tools are `pg_dump` and `pg_restore`. This project uses the MSYS2 installation because the EDB installer download returned HTTP 403.

1. Install MSYS2 from [msys2.org](https://www.msys2.org/) if it is not already installed. The instructions below assume it is installed at `C:\msys64`.
2. Open **MSYS2 UCRT64** from the Windows Start menu and update the package list and installed tools:

   ```bash
   pacman -Syu
   ```

   If MSYS2 asks you to close the window, close it, reopen **MSYS2 UCRT64**, and run:

   ```bash
   pacman -Su
   ```

3. Install PostgreSQL tools:

   ```bash
   pacman -S --needed mingw-w64-ucrt-x86_64-postgresql
   ```

   Type `Y` if asked to confirm.
4. Open PowerShell and confirm the tools are available:

   ```powershell
   $env:Path = 'C:\msys64\ucrt64\bin;' + $env:Path
   pg_dump --version
   pg_restore --version
   ```

   Run the PATH command in every new PowerShell window before running the backup script. If MSYS2 is installed elsewhere, replace `C:\msys64` with its actual folder.

## Configure the backup settings once

Edit the root `.env` file in this repository and add these entries. Copy host, port, database, and username from the correct Supabase project’s **Connect → Session pooler** details. Replace the placeholders locally.

```dotenv
SUPABASE_BACKUP_HOST=your-session-pooler-host
SUPABASE_BACKUP_PORT=5432
SUPABASE_BACKUP_DATABASE=postgres
SUPABASE_BACKUP_USER=postgres.your-project-ref
SUPABASE_BACKUP_PASSWORD=your-raw-database-password
SUPABASE_BACKUP_SCHEMA=public
SUPABASE_BACKUP_DIR=
PG_DUMP_PATH=C:\msys64\ucrt64\bin\pg_dump.exe
```

- `SUPABASE_BACKUP_PASSWORD` is the **database password**, not the Supabase website password. Enter the raw password; do not URL-encode it. If it contains whitespace or `#`, wrap the value in double quotes.
- Leave `SUPABASE_BACKUP_DIR` blank to save backups under `Documents\ServiceDirectoryBackups`. You can set it to a different private folder outside this repository.
- `PG_DUMP_PATH` must point to the installed `pg_dump.exe`. The script finds `pg_restore.exe` beside it.
- `.env` is ignored by Git. Never put real credentials in `.env.example`, commit `.env`, or share the database password.

## Run a backup

Open PowerShell in the repository root:

```powershell
$env:Path = 'C:\msys64\ucrt64\bin;' + $env:Path
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\scripts\backup-supabase.ps1
```

The execution-policy setting applies only to that PowerShell process. The script prints **“Backup created and archive verification passed”**, the backup file path, and its size only after `pg_dump` succeeds and `pg_restore` can read the archive. Each successful run creates a new timestamped file and does not overwrite earlier backups.

If the script reports a password authentication failure, it did not create a verified backup. Recheck the project, session-pooler username, and raw database password in `.env`. Do not run the migration until the script reports success. Do not put a password directly in the PowerShell command.

## Complete the migration

Run these commands from the repository root after the backup script reports success:

```powershell
npx prisma generate
npx prisma validate
npm run build
npx prisma migrate status
```

If Prisma generation reports a Windows `EPERM` file-lock error, stop only the development server or build process you started for this project with `Ctrl+C`, open a fresh PowerShell window, restore the MSYS2 PATH, and retry `npx prisma generate`. Do not terminate unidentified Node processes.

Review `npx prisma migrate status`. It should show the intended Supabase database and the pending user-contacts migration. If it targets the wrong database, stop here and correct the environment first.

When the status output confirms the correct database and the new migration is pending, apply the existing migration:

```powershell
npx prisma migrate deploy
npx prisma migrate status
```

The final status should show no pending migrations. Use `migrate deploy` for the configured Supabase database. Do not run `prisma migrate dev` against it.

## Keep the backup safe

Keep the generated `.dump` file private; it contains database records. Do not commit it to Git or upload it publicly. Do not delete it until you have confirmed the migration and application are working.

The migration adds the account/contact/token tables and related indexes and foreign keys. It is intended to preserve existing directory records. Keep the verified backup as the recovery copy before applying it.

## for continuing see the claude chat last prompt answer

## important command to run the app without facing the error for 
Get-Content .env | ForEach-Object { if ($_ -match '^\s*DATABASE_URL\s*=\s*(.+)$') { $val = $matches[1].Trim().Trim('"').Trim("'"); if ($val -notmatch '^#') { $env:DATABASE_URL = $val } } }; npm run dev 