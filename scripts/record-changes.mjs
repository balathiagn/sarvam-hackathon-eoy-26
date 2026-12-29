// Capture an isolated replay of the public, fictional comparison from the built app.
import { server } from '../server.mjs'
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import ff from '@ffmpeg-installer/ffmpeg'
import assert from 'node:assert/strict'
const out = '.recording/changes'
await mkdir(out, { recursive: true })
await mkdir('submission', { recursive: true })
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
let browser
const frames = [],
  offsets = []
try {
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--mute-audio'],
  })
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await p.goto('http://127.0.0.1:' + server.address().port)
  const button = (name) =>
    p.getByRole('button', { name, exact: typeof name === 'string' }).first()
  await button(/Explore changes/).waitFor()
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(500)
  const start = performance.now()
  const t = () => (performance.now() - start) / 1000
  async function capture() {
    const filename = 'shot' + frames.length + '.jpg'
    frames.push({ filename, time: t() })
    await p.screenshot({
      path: out + '/' + filename,
      type: 'jpeg',
      quality: 94,
    })
    await p.waitForTimeout(60)
  }
  async function until(sec) {
    while (t() < sec) await capture()
  }
  await until(1.45)
  await button(/Explore changes/).click()
  await until(3.25)
  await p.locator('#month').press('ArrowRight')
  await until(3.7)
  await p.locator('#month').press('End')
  await until(5.15)
  await button('Play all changes').click()
  let end = false
  while (t() < 55 && !end) {
    const current = await p.locator('dialog').evaluate((d) => {
      const a = d.querySelector('audio')
      return a && { url: a.src, time: a.currentTime, ended: a.ended }
    })
    const id = current?.url?.match(/ta(\d)\.mp3/)?.[1]
    if (id && current.time > 0)
      offsets[+id] ??= Math.round((t() - current.time) * 1000)
    if (id === '3' && current.ended) end = true
    await capture()
  }
  assert.ok(end && offsets.length === 4)
  await button('Close').click()
  await button('Check yourself').click()
  await until(54.1)
  await p.locator('.choices button').first().click()
  await until(56.6)
  await p.locator('dialog summary').click()
  await until(59.9)
  await writeFile(
    out + '/frames.txt',
    frames
      .map(
        ({ filename, time }, i) =>
          'file ' +
          filename +
          '\nduration ' +
          Math.max(0.01, (frames[i + 1]?.time ?? 60) - time),
      )
      .join('\n') + '\n',
  )
  console.log('Captured', frames.length, 'frames. Audio offsets in ms', offsets)
} finally {
  await browser?.close()
  server.close()
}
execFileSync(ff.path, [
  '-loglevel',
  'error',
  '-y',
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  out + '/frames.txt',
  ...offsets.flatMap((_, i) => ['-i', 'public/brief/ta' + i + '.mp3']),
  '-filter_complex',
  offsets
    .map(
      (t, i) =>
        '[' + (i + 1) + ':a]aresample=48000,adelay=' + t + '[a' + i + ']',
    )
    .join(';') +
    ';[a0][a1][a2][a3]amix=inputs=4:duration=longest:dropout_transition=0,volume=3.85,alimiter=limit=0.93:level=0,apad[out]',
  '-map',
  '0:v',
  '-map',
  '[out]',
  '-vf',
  'fps=24,tpad=stop_mode=clone:stop_duration=2',
  '-pix_fmt',
  'yuv420p',
  '-c:v',
  'libx264',
  '-preset',
  'veryfast',
  '-crf',
  '16',
  '-c:a',
  'aac',
  '-b:a',
  '160k',
  '-t',
  '60',
  '-movflags',
  '+faststart',
  'submission/Samjhauta-Compare.mp4',
])
