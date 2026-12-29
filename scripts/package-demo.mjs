import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { basename } from 'node:path'
import { zipSync } from 'fflate'
// Explicit allowlist. No environment files, browser data or live uploads.
const files = [
  'submission/Samjhauta.md',
  'submission/DEMO.md',
  'submission/Samjhauta.mp4',
  'submission/Samjhauta-Compare.mp4',
  'output/pdf/Sample-Wage-Settlement.pdf',
  'output/pdf/Sample-Wage-Settlement-Revised.pdf',
]
const entries = await Promise.all(
  files.map(async (path) => [basename(path), await readFile(path)]),
)
await mkdir('output', { recursive: true })
await writeFile(
  'output/Samjhauta-demo.zip',
  zipSync(Object.fromEntries(entries)),
)
