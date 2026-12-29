import { server } from '../server.mjs'
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import ff from '@ffmpeg-installer/ffmpeg'
await mkdir('.recording', { recursive: true })
await mkdir('submission', { recursive: true })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto('http://127.0.0.1:' + server.address().port)
  const demo = page.getByRole('button', { name: 'Play Tamil demo' })
  await demo.waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  const time = performance.now()
  await demo.click()
  const frames = []
  while (performance.now() - time < 15000) {
    const t = (performance.now() - time) / 1000
    const filename = 'f' + frames.length + '.jpg'
    await page.screenshot({
      path: '.recording/' + filename,
      type: 'jpeg',
      quality: 95,
    })
    frames.push({ t, filename })
  }
  if (!(await page.getByText('₹10,000', { exact: true }).isVisible()))
    throw Error('Missing result')
  await writeFile(
    '.recording/frames.txt',
    frames
      .map(
        ({ t, filename }, i) =>
          'file ' + filename + '\nduration ' + ((frames[i + 1]?.t ?? 15) - t),
      )
      .join('\n') + '\n',
  )
  console.log('Recorded', frames.length, 'frames')
} finally {
  await browser.close()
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
  '.recording/frames.txt',
  '-i',
  'public/ask.wav',
  '-i',
  'public/reply.wav',
  '-i',
  'public/clarify.wav',
  '-filter_complex',
  '[1:a]aresample=48000,adelay=100[a];[2:a]aresample=48000,adelay=3050[b];[3:a]aresample=48000,adelay=6620[c];[a][b][c]amix=inputs=3:duration=longest:dropout_transition=0,volume=2.9,alimiter=limit=0.91:level=0,apad[out]',
  '-map',
  '0:v',
  '-map',
  '[out]',
  '-vf',
  'fps=30,tpad=stop_mode=clone:stop_duration=16',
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
  '15',
  '-movflags',
  '+faststart',
  'submission/Samjhauta.mp4',
])
