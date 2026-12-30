import { buildApp } from './app.ts'

const app = await buildApp({ logger: true })

// Without this, Docker waits 10 seconds and then kills the process.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    await app.close()
    process.exit(0)
  })
}

try {
  await app.listen({ host: '0.0.0.0', port: Number(process.env.PORT ?? 3000) })
} catch (error) {
  app.log.error(error)
  process.exit(1)
}
