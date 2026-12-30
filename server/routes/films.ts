import fastifyStatic from '@fastify/static'
import type { FastifyInstance } from 'fastify'

const videoSchema = {
  params: {
    type: 'object',
    properties: { id: { type: 'string', pattern: '^[0-9]+$' } },
    required: ['id'],
  },
}

export async function filmRoutes(app: FastifyInstance, { filmsRoot }: { filmsRoot: string }) {
  // Only adds reply.sendFile, which handles Range requests: no file is listed or served directly.
  await app.register(fastifyStatic, { root: filmsRoot, serve: false })

  app.get<{ Params: { id: string } }>(
    '/films/:id/video',
    { schema: videoSchema },
    (request, reply) => reply.sendFile(`${request.params.id}.mp4`),
  )
}
