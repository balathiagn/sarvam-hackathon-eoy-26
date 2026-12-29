import { readFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import ff from '@ffmpeg-installer/ffmpeg'
import { languages, verifyPages } from '../analysis.mjs'
import { hear } from '../sarvam.mjs'
import assert from 'node:assert/strict'
const quote = 'The employer shall pay ₹72,000 in six equal monthly instalments.'
const queue =
  process.argv.length > 2 ? process.argv.slice(2) : Object.keys(languages)
async function test() {
  while (queue.length) {
    const lang = queue.shift()
    try {
      const [c] = verifyPages(
        [{ text: quote, page: 1 }],
        [{ quote, plain: 'test', question: 'test' }],
        lang,
      )
      assert.ok(
        (c.question && c.plain.includes('12000')) ||
          (lang === 'en' && c.plain.includes('12,000')),
      )
      const bytes = await readFile('public/brief/' + lang + '2.mp3')
      const raw = execFileSync(
        ff.path,
        [
          '-loglevel',
          'error',
          '-i',
          'pipe:0',
          '-ar',
          '16000',
          '-ac',
          '1',
          '-f',
          'wav',
          'pipe:1',
        ],
        { input: bytes },
      )
      const text = await hear(new Blob([raw], { type: 'audio/wav' }), lang)
      assert.ok(text.length > 5)
      console.log(lang, text.slice(0, 44))
    } catch (e) {
      console.error(lang, e.cause?.message || e.message)
      process.exitCode = 1
    }
  }
}
await Promise.all([test(), test()])
