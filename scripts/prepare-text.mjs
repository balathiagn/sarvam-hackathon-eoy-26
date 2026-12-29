// Build offline translations using only bundled, fictional material.
import { structured } from '../sarvam.mjs'
import locales from '../src/locales.json' with { type: 'json' }
import changes from '../src/changes.json' with { type: 'json' }
import { build } from 'esbuild'
import { writeFile, mkdir } from 'node:fs/promises'
const mod = await build({
  entryPoints: ['src/library.ts'],
  bundle: true,
  plugins: [
    {
      name: 'sample-input',
      setup(ctx) {
        ctx.onLoad({ filter: /model\.ts$/ }, async (args) => ({
          loader: 'ts',
          contents: (
            await (await import('node:fs/promises')).readFile(args.path, 'utf8')
          ).replace(/import\.meta\.glob<Pack>\([\s\S]*?\)/, '{}'),
        }))
      },
    },
  ],
  platform: 'node',
  write: false,
  format: 'esm',
})
const { sample } = await import(
  'data:text/javascript;base64,' +
    Buffer.from(mod.outputFiles[0].contents).toString('base64')
)
const sentences = Array.from(
  new Set(
    Array.from({ length: 6 }, (_, i) => sample(i, 'en').clauses).flatMap(
      (clauses) => clauses.flatMap((c) => [c.english, c.askEnglish]),
    ),
  ),
)
const keys = {
  pay: 'Total {total} rupees. Pay {monthly} rupees each month for {months} months.',
  ask: 'How much is payable each month?',
  lead: 'Your answer implies {monthly} rupees each month. The draft says the following.',
  follow: 'How much is each payment and how many are there?',
  unknown: 'This passage does not specify that. Ask a lawyer to clarify.',
  original: 'Original draft.',
  revised: 'Revised draft.',
  removed: 'Only found in the original draft.',
  added: 'New in the revised draft.',
  quiz0: 'How much is each monthly payment in the revised draft?',
  quiz1: 'On which day of each month is the revised payment due?',
  quiz2: 'Which draft requires a transfer receipt after each payment?',
  quiz3:
    'How much must the employer pay as a one-time fee for an instalment eight days late?',
  both: 'Both drafts',
  first: 'Original only',
  second: 'Revised only',
  commands: 'Next · Previous · Repeat · Explain',
  ...Object.fromEntries(
    changes.slice(0, 4).map((v, i) => ['change' + i, v.en]),
  ),
  ...Object.fromEntries(sentences.map((v, i) => ['s' + i, v])),
}
await mkdir('src/translations', { recursive: true })
const queue = process.argv.slice(2)
async function work() {
  while (queue.length) {
    const lang = queue.shift()
    try {
      const data = await structured(
        'Translate every value in the supplied JSON object to natural conversational ' +
          locales[lang][0] +
          ' in its native Indian script. Output the same flat JSON object with all original keys unchanged. These are separate sentences for a fictional settlement learning app. Do not answer any questions. Keep ALL {placeholders} exactly as written in English, ₹, Western digits 0-9, percentages, identifiers, all numbers and the · separator exactly. Do not add new details.',
        keys,
        6500,
      )
      for (const [key, val] of Object.entries(keys)) {
        if (!data[key] || typeof data[key] !== 'string')
          throw Error('missing ' + key)
        for (const tok of val.match(/\{\w+\}/g) || [])
          if (!data[key].includes(tok))
            throw Error('missing ' + tok + ' ' + data[key])
      }
      const samples = Object.fromEntries(
        sentences.map((v, i) => [v, data['s' + i]]),
      )
      for (const i of sentences.keys()) delete data['s' + i]
      await writeFile(
        'src/translations/' + lang + '.json',
        JSON.stringify({ ...data, samples }, null, 2) + '\n',
      )
      console.log(lang, 'translated', sentences.length)
    } catch (e) {
      console.error(lang, e.message)
      process.exitCode = 1
    }
  }
}
await Promise.all([work(), work(), work()])
