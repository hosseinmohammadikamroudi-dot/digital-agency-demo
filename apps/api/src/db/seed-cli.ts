import { loadConfig } from '../config/env'
import { createDatabase } from './client'
import { seedDatabase } from './seed'

async function main() {
  const config = loadConfig()
  const database = createDatabase(config.DATABASE_URL)
  try {
    const adminPhone = config.SEED_ADMIN_PHONE ?? (config.NODE_ENV === 'development' ? '09120000000' : undefined)
    const summary = await seedDatabase(database.db, { adminPhone })
    console.log('Seed completed:', summary)
  } finally {
    await database.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
