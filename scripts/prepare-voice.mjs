import changes from '../src/changes.json' with { type: 'json' }
import { speak } from '../sarvam.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import ff from '@ffmpeg-installer/ffmpeg'
await mkdir('public/brief', { recursive: true })
import locales from '../src/locales.json' with { type: 'json' }
const queue =
  process.argv.length > 2 ? process.argv.slice(2) : Object.keys(locales)
async function work() {
  while (queue.length) {
    const lang = queue.shift()
    const pack = ['ta', 'en', 'hi'].includes(lang)
      ? null
      : (
          await import('../src/translations/' + lang + '.json', {
            with: { type: 'json' },
          })
        ).default
    for (const [i, row] of changes.entries()) {
      const text = pack ? pack['change' + i] : row[lang]
      if (!text) continue
      const name = 'public/brief/' + lang + i + '.mp3'
      try {
        const raw = await speak(text, lang)
        const mp3 = execFileSync(
          ff.path,
          [
            '-loglevel',
            'error',
            '-i',
            'pipe:0',
            '-b:a',
            '80k',
            '-f',
            'mp3',
            'pipe:1',
          ],
          { input: raw },
        )
        await writeFile(name, mp3)
        console.log(name, mp3.length)
      } catch (e) {
        console.error(name, e.message)
        process.exitCode = 1
      }
    }
  }
}
await Promise.all([work(), work()])
