import { buildApp } from './app'
import { loadConfig } from './config/env'
import { startDocumentJobWorker } from './services/document-jobs.service'

async function main(): Promise<void> {
  const config = loadConfig()
  const app = await buildApp({ config })
  const documentWorker = startDocumentJobWorker(app.deps, app.log)

  const shutdown = async (signal: string): Promise<void> => {
    app.log.info({ signal }, 'Shutting down API server')
    try {
      documentWorker.stop()
      await app.close()
      process.exit(0)
    } catch (error) {
      app.log.error({ err: error }, 'Error during shutdown')
      process.exit(1)
    }
  }

  process.on('SIGINT', () => {
    void shutdown('SIGINT')
  })
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM')
  })

  try {
    await app.listen({ host: config.HOST, port: config.PORT })
  } catch (error) {
    app.log.error({ err: error }, 'Failed to start API server')
    process.exit(1)
  }
}

void main()
