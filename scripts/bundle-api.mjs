import * as esbuild from 'esbuild'
import { readdir } from 'node:fs/promises'
import path from 'node:path'

async function entries(dir) {
  const found = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) found.push(...await entries(full))
    else if (entry.name.endsWith('.ts')) found.push(full)
  }
  return found
}

const sources = await entries('api-src')
await esbuild.build({
  entryPoints: sources.map((source) => ({
    in: source,
    out: path.join('api', path.relative('api-src', source).replace(/\.ts$/, '')),
  })),
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  target: 'node22',
  outdir: '.',
})
