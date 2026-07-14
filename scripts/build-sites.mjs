import { execFileSync } from 'node:child_process'
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const clientDir = join(root, '.sites-client')
const distDir = join(root, 'dist')
const viteBin = join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'vite.cmd' : 'vite')

await rm(clientDir, { recursive: true, force: true })
await rm(distDir, { recursive: true, force: true })

execFileSync(viteBin, ['build', '--outDir', clientDir], {
  cwd: root,
  env: process.env,
  stdio: 'inherit',
})

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
}

async function collectFiles(directory) {
  const output = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = join(directory, entry.name)
    if (entry.isDirectory()) output.push(...await collectFiles(absolute))
    else output.push(absolute)
  }
  return output
}

const assets = {}
for (const absolute of await collectFiles(clientDir)) {
  const relativePath = relative(clientDir, absolute).split(sep).join('/')
  const path = relativePath === 'index.html' ? '/' : `/${relativePath}`
  assets[path] = {
    body: await readFile(absolute, 'utf8'),
    type: MIME[extname(relativePath)] ?? 'application/octet-stream',
  }
}

const workerSource = `// Generated Sites Worker: embeds the complete offline-first client bundle.\n` +
  `const ASSETS = ${JSON.stringify(assets)};\n` +
  `export default {\n` +
  `  async fetch(request, env, ctx) {\n` +
  `    void env; void ctx;\n` +
  `    const url = new URL(request.url);\n` +
  `    let asset = ASSETS[url.pathname];\n` +
  `    if (!asset && request.headers.get("accept")?.includes("text/html")) asset = ASSETS["/"];\n` +
  `    if (!asset) return new Response("Not found", { status: 404 });\n` +
  `    const immutable = url.pathname.startsWith("/assets/") || url.pathname.startsWith("/workbox-");\n` +
  `    const headers = {\n` +
  `      "content-type": asset.type,\n` +
  `      "cache-control": immutable ? "public, max-age=31536000, immutable" : "no-cache",\n` +
  `      "x-content-type-options": "nosniff",\n` +
  `    };\n` +
  `    if (url.pathname === "/sw.js") headers["service-worker-allowed"] = "/";\n` +
  `    return new Response(request.method === "HEAD" ? null : asset.body, { headers });\n` +
  `  },\n` +
  `};\n`

await mkdir(join(distDir, 'server'), { recursive: true })
await mkdir(join(distDir, '.openai'), { recursive: true })
await writeFile(join(distDir, 'server', 'index.js'), workerSource)
await cp(join(root, '.openai', 'hosting.json'), join(distDir, '.openai', 'hosting.json'))

console.log(`Sites artifact created with ${Object.keys(assets).length} embedded assets`)
