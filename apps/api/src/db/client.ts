import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

export function createDatabase(url: string) {
  const client = postgres(url, {
    max: 10,
    onnotice: () => undefined,
  })
  const db = drizzle(client, { schema })
  return {
    db,
    client,
    close: async () => {
      await client.end({ timeout: 5 })
    },
  }
}

export type Database = ReturnType<typeof createDatabase>['db']
export type DbTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export type DbExecutor = Database | DbTransaction
export type SqlClient = ReturnType<typeof createDatabase>['client']
