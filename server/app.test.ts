import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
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
