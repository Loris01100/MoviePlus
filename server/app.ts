import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import fastifyStatic from '@fastify/static'
import Fastify, { type FastifyServerOptions } from 'fastify'
import { filmRoutes } from './routes/films.ts'
import { healthRoutes } from './routes/health.ts'

const defaultWebRoot = fileURLToPath(new URL('../web/dist', import.meta.url))
const defaultMediaRoot =
  process.env.MEDIA_ROOT ?? fileURLToPath(new URL('../media', import.meta.url))

export async function buildApp(
  options: FastifyServerOptions = {},
  webRoot = defaultWebRoot,
  mediaRoot = defaultMediaRoot,
) {
  const app = Fastify(options)

  await app.register(healthRoutes, { prefix: '/api' })
  await app.register(filmRoutes, { prefix: '/api', filmsRoot: join(mediaRoot, 'films') })

  // In development the interface is served by Vite, so the build may not exist.
  if (existsSync(webRoot)) {
    await app.register(fastifyStatic, { root: webRoot })
  } else {
    app.log.warn(`Web build not found in ${webRoot}: only the API is served`)
  }

  return app
}
