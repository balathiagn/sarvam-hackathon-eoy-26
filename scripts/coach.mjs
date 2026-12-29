import { server } from '../server.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'
if (!process.env.SARVAM_API_KEY)
  throw Error('Set the key to test the live conversation')
await mkdir('.recording', { recursive: true })
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
let browser, p
try {
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--mute-audio',
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--use-file-for-fake-audio-capture=' +
        resolve('public/reply.wav') +
        '%noloop',
    ],
  })
  p = await browser.newPage({ viewport: { width: 1350, height: 950 } })
  p.setDefaultTimeout(45000)
  p.on('pageerror', (e) => console.error(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) console.error(r.url(), r.status())
  })
  await p.goto('http://127.0.0.1:' + server.address().port)
  const click = (name) =>
    p
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  const dialog = p.locator('dialog')
  await click(/Wage settlement/)
  if (!process.argv.includes('--voice-only')) {
    await click('Explain')
    for (const level of ['Very simple', 'Detailed', 'Example']) {
      const res = p.waitForResponse('**/api/explain')
      await click(level)
      const data = await (await res).json()
      assert.match(data.explanation, /\p{Script=Tamil}/u)
      assert.ok(data.proof)
      await p.locator('.levels details').waitFor()
    }
    console.log('All four explanation levels passed.')
  }
  await click('Hands-free')
  const result = p.waitForResponse('**/api/answer')
  await click('Start conversation')
  const turn = await (await result).json()
  console.log('Synthetic hands-free Tamil answer', turn.state)
  assert.equal(turn.state, 'different')
  await dialog.getByText(/You said/).waitFor()
  await dialog.getByRole('button', { name: 'Next', exact: true }).click()
  await dialog.getByText('First payment', { exact: true }).waitFor()
  await click('Stop session')
  await dialog.getByText('Microphone off').waitFor()
  await click('Close')
  await click('Practice')
  await dialog.locator('select').selectOption('0')
  await click('Generate scenario')
  await dialog
    .getByLabel('Scenario answer')
    .fill('இன்னும் பத்தாயிரம் ரூபாய் கிடைக்க வேண்டும்.')
  const scored = p.waitForResponse('**/api/grade')
  await click('Check scenario')
  const score = await (await scored).json()
  assert.equal(score.math.balance, 10000)
  assert.equal(score.state, 'consistent')
  await dialog.getByText('Matches the draft').waitFor()
  const next = p.waitForResponse('**/api/scenario')
  await click('New challenge')
  assert.equal((await (await next).json()).paid, 4)
  await click('Close')
  await click('Understanding map')
  await dialog.getByText('Latest practice').waitFor()
  await click(/Revisit unclear clauses/)
  await p.locator('.retry-line').waitFor()
  await click('Next priority')
  await click('Exit revisit')
  console.log(
    'Spoken review, generated challenge, verified answer and review queue passed.',
  )
  await click('Red flags')
  await dialog.getByText('Scope of release').first().waitFor()
  await click(/Not found/)
  await dialog.getByText('Missed payment').waitFor()
  await click('Close')
  await click('What if?')
  const sliders = dialog.getByRole('slider')
  await sliders.first().press('ArrowRight')
  await dialog.getByText('₹50,000', { exact: true }).waitFor()
  await dialog.locator('textarea').fill('ஒரு மாதத்திற்கு எவ்வளவு பணம் கிடைக்கும்?')
  const hypothetical = p.waitForResponse('**/api/ask-drafts')
  await click('Explore')
  const answer = await (await hypothetical).json()
  assert.ok(answer.references.length)
  await dialog.locator('.captions').waitFor()
  await click('Close')
  console.log(
    'Simulated balance, free-form Tamil question, evidence and red flags passed.',
  )
} catch (e) {
  if (p)
    await p.screenshot({ path: '.recording/coach-error.png', fullPage: true })
  throw e
} finally {
  await browser?.close()
  server.close()
}
