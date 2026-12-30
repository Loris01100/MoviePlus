import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { buildApp } from './app.ts'

test('serves the interface and the API', async (t) => {
  const webRoot = await mkdtemp(join(tmpdir(), 'movieplus-'))
  await writeFile(join(webRoot, 'index.html'), '<h1>MoviePlus</h1>')
  const app = await buildApp({}, webRoot)
  t.after(async () => {
    await app.close()
    await rm(webRoot, { recursive: true })
  })

  const page = await app.inject('/')
  assert.equal(page.statusCode, 200)
  assert.match(page.body, /MoviePlus/)

  const health = await app.inject('/api/health')
  assert.deepEqual(health.json(), { status: 'ok' })
})

test('starts without a web build', async (t) => {
  const app = await buildApp({}, join(tmpdir(), 'movieplus-missing-build'))
  t.after(() => app.close())

  assert.equal((await app.inject('/api/health')).statusCode, 200)
  assert.equal((await app.inject('/')).statusCode, 404)
})

test('streams a film with Range support', async (t) => {
  const mediaRoot = await mkdtemp(join(tmpdir(), 'movieplus-media-'))
  await mkdir(join(mediaRoot, 'films'))
  await writeFile(join(mediaRoot, 'films', '1.mp4'), '0123456789')
  await writeFile(join(mediaRoot, 'secret.mp4'), 'secret')
  const app = await buildApp({}, join(tmpdir(), 'movieplus-missing-build'), mediaRoot)
  t.after(async () => {
    await app.close()
    await rm(mediaRoot, { recursive: true })
  })

  const url = '/api/films/1/video'

  const full = await app.inject(url)
  assert.equal(full.statusCode, 200)
  assert.equal(full.headers['content-type'], 'video/mp4')
  assert.equal(full.headers['accept-ranges'], 'bytes')
  assert.equal(full.body, '0123456789')

  const middle = await app.inject({ url, headers: { range: 'bytes=4-6' } })
  assert.equal(middle.statusCode, 206)
  assert.equal(middle.headers['content-range'], 'bytes 4-6/10')
  assert.equal(middle.body, '456')

  const toEnd = await app.inject({ url, headers: { range: 'bytes=7-' } })
  assert.equal(toEnd.statusCode, 206)
  assert.equal(toEnd.body, '789')

  const outside = await app.inject({ url, headers: { range: 'bytes=50-' } })
  assert.equal(outside.statusCode, 416)

  assert.equal((await app.inject('/api/films/2/video')).statusCode, 404)
  assert.equal((await app.inject('/api/films/..%2Fsecret/video')).statusCode, 400)
})
