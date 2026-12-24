import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type { Database } from './client'

function resolveMigrationsFolder(): string {
  const configured = process.env.MIGRATIONS_DIR?.trim()
  if (configured) {
    const resolved = path.resolve(configured)
    if (!existsSync(resolved)) {
      throw new Error(`MIGRATIONS_DIR does not exist: ${resolved}`)
    }
    return resolved
  }
  const here = path.dirname(fileURLToPath(import.meta.url))
  const candidates = [
    // Development: apps/api/src/db -> apps/api/drizzle
    path.resolve(here, '../../drizzle'),
    // Compiled: apps/api/dist -> apps/api/drizzle
    path.resolve(here, '../drizzle'),
    // Docker image: /app/dist -> /app/drizzle
    path.resolve(process.cwd(), 'drizzle'),
  ]
  const found = candidates.find((candidate) => existsSync(path.join(candidate, 'meta', '_journal.json')))
  if (!found) {
    throw new Error(`Migrations folder not found. Checked: ${candidates.join(', ')}`)
  }
  return found
}

export async function runMigrations(db: Database): Promise<void> {
  const migrationsFolder = resolveMigrationsFolder()
  await migrate(db, { migrationsFolder })
}
