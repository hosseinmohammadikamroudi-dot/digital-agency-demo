import { loadConfig } from '../config/env'
import { createDatabase } from './client'
import { runMigrations } from './migrate'

async function main() {
  const config = loadConfig()
  const database = createDatabase(config.DATABASE_URL)
  try {
    await runMigrations(database.db)
    console.log('Migrations completed.')
  } finally {
    await database.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
