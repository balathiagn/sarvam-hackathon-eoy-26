// Only checked-in UI strings are used as translation inputs. No documents or user data.
import ts from 'typescript'
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
import locales from '../src/locales.json' with { type: 'json' }
import { structured } from '../sarvam.mjs'
const keys = new Set()
for (const path of (await readdir('src')).filter(
  (f) =>
    f.endsWith('.tsx') || ['checks.ts', 'model.ts', 'library.ts'].includes(f),
)) {
  const src = ts.createSourceFile(
    path,
    await readFile('src/' + path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  )
  function visit(n) {
    if (ts.isJsxText(n) || ts.isStringLiteral(n)) {
      const key = n.text.trim().replace(/\s+/g, ' ')
      if (
        key.length > 1 &&
        (/[A-Z][a-z]/.test(key) || (ts.isJsxText(n) && /[a-z]/.test(key))) &&
        !/^\.{1,2}\/|\.pdf$|^image|^audio\/|[{}<>]|^\/|^[\w.-]+\.txt$|^AbortError|^NotAllowedError|^application|^Noto|^Samjhauta[.-]|^http|^UTF/i.test(
          key,
        ) &&
        !/[^\u0000-\u024F₹·’‘“”–—…×→−?]/u.test(key) &&
        !key.includes('return ') &&
        key !== 'Samjhauta'
      )
        keys.add(key)
    }
    ts.forEachChild(n, visit)
  }
  visit(src)
}
for (const line of (await readFile('scripts/extra-labels.txt', 'utf8')).split(
  '\n',
))
  if (line.trim()) keys.add(line.trim())
for (const k of JSON.parse(
  await readFile('src/interface/labels.json', 'utf8').catch(() => '[]'),
))
  keys.add(k)
const entries = [...keys].sort()
await mkdir('src/interface', { recursive: true })
await writeFile(
  'src/interface/labels.json',
  JSON.stringify(entries, null, 2) + '\n',
)
console.log('Interface labels', entries.length)
if (!process.argv.includes('--translate')) process.exit(0)
const jobs = Object.keys(locales).filter((k) => k !== 'en')
const delay = (ms) => new Promise((done) => setTimeout(done, ms))
async function run() {
  while (jobs.length) {
    const lang = jobs.shift(),
      file = 'src/interface/' + lang + '.json'
    let output = JSON.parse(await readFile(file, 'utf8').catch(() => '{}'))
    const save = () =>
      writeFile(
        file,
        JSON.stringify(
          Object.fromEntries(
            entries.filter((k) => output[k]).map((k) => [k, output[k]]),
          ),
          null,
          2,
        ) + '\n',
      )
    for (let retry = 0; retry < 3; retry++) {
      const missing = entries.filter((k) => !output[k])
      const batch = retry ? 24 : 80
      for (let i = 0; i < missing.length; i += batch) {
        const input = Object.fromEntries(
          missing.slice(i, i + batch).map((key, n) => ['k' + n, key]),
        )
        try {
          const result = await structured(
            'Translate the UI labels for a legal document comprehension app to natural ' +
              locales[lang][0] +
              ' using its native script. Output the SAME flat JSON object, keep ALL k0, k1, etc keys. Use short, clear mobile labels. Each value is a separate UI string, possibly part of a sentence. Keep numerals, ₹ and names Sarvam and Samjhauta intact. Translate commands and questions without answering them. Translate every single value. Never include markup.',
            input,
            5800,
          )
          for (const [id, key] of Object.entries(input)) {
            const v = result[id]
            if (
              typeof v === 'string' &&
              v.trim() &&
              v.length < key.length * 6 + 40 &&
              !/[<>{}]/.test(v)
            )
              output[key] = v.trim()
          }
          await save()
        } catch (e) {
          console.warn(lang, e.message)
          await delay(1900)
        }
      }
    }
    const remaining = entries.filter((k) => !output[k])
    console.log(lang, Object.keys(output).length, 'missing', remaining.length)
    if (remaining.length) process.exitCode = 1
  }
}
await Promise.all([run(), run(), run()])
