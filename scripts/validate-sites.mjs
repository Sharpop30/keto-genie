import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const workerPath = resolve(root, 'dist/server/index.js')
const manifestPath = resolve(root, 'dist/.openai/hosting.json')

const [source, manifest] = await Promise.all([
  readFile(workerPath, 'utf8'),
  readFile(manifestPath, 'utf8'),
])

JSON.parse(manifest)
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
const workerModule = await import(moduleUrl)
assert.equal(typeof workerModule.default?.fetch, 'function', 'dist/server/index.js must export default.fetch')

const response = await workerModule.default.fetch(new Request('https://example.test/'))
assert.equal(response.status, 200)
assert.match(response.headers.get('content-type') ?? '', /text\/html/)
assert.match(await response.text(), /keto-genie/)

console.log('Sites artifact is valid and serves the application shell')
