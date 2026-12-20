import { createDatabase } from '../db/client'
import { runMigrations } from '../db/migrate'
import { seedDatabase } from '../db/seed'

export default async function setup(): Promise<void> {
  const databaseUrl = process.env.TEST_DATABASE_URL ?? 'postgres://agency:agency_dev@localhost:5432/agency_test'
  const database = createDatabase(databaseUrl)
  try {
    await database.client`select 1`
    await runMigrations(database.db)
    await seedDatabase(database.db)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new Error(
      `API test infrastructure is not reachable at ${databaseUrl}.\n` +
        'Start PostgreSQL and Redis (for example with `npm run infra:up`) and retry.\n' +
        `Original error: ${reason}`,
      { cause: error },
    )
  } finally {
    await database.close()
  }
}
