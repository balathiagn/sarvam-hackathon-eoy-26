import { server } from '../server.mjs'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const tamilComparison = process.argv.includes('--tamil-comparison')
const live = tamilComparison || process.argv.includes('--live')
if (live && !process.env.SARVAM_API_KEY) throw Error('Set SARVAM_API_KEY first')
await mkdir('.recording', { recursive: true })
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const url = 'http://127.0.0.1:' + server.address().port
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
  p = await browser.newPage({ viewport: { width: 1440, height: 950 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.stack)
  })
  p.on('response', (r) => {
    if (r.status() > 399) console.error(r.status(), r.url())
  })
  p.setDefaultTimeout(10000)
  const click = (name) =>
    p
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  const snap = async (name) => {
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(360)
    await p.screenshot({ path: '.recording/' + name + '.png', fullPage: true })
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      'overflow ' + name,
    )
  }
  await p.goto(url)
  await snap('home')
  await click(/Wage settlement/)
  await snap('workspace')
  await click('Explain')
  await click('Save review')
  await p
    .getByRole('dialog')
    .getByRole('button', { name: 'Save review' })
    .click()
  await click('Next clause')
  await p.getByRole('button', { name: 'Saved', exact: true }).waitFor()
  await p.reload()
  await click('My reviews')
  await click(/Resume Wage/)
  assert.equal(
    await p
      .getByRole('button', { name: /First payment/ })
      .getAttribute('aria-current'),
    'true',
  )
  await click('Report')
  const download = p.waitForEvent('download', { timeout: 30000 })
  await click('Download PDF')
  await (await download).saveAs('.recording/report.pdf')
  await click('My reviews')
  await click(/Delete Wage/)
  await click('Delete saved copy')
  await p.getByText('No saved reviews yet').waitFor()
  await click('Compare')
  await click('Try a sample comparison')
  await snap('compare')
  await click('Home')
  await click('Dark theme')
  await p.setViewportSize({ width: 390, height: 844 })
  await snap('mobile')
  await click(/Rental agreement/)
  await snap('mobile-review')
  await click('Draft')
  await snap('mobile-draft')
  await click('Home')
  await click('Light theme')
  await p.setViewportSize({ width: 1380, height: 900 })
  for (const [choice, name] of [
    ['hi', /Loan agreement/],
    ['en', /Employment contract/],
    ['ta', /General settlement/],
  ]) {
    await p.locator('header select').selectOption(choice)
    await click(name)
    await p.locator('h2[lang=' + choice + ']').waitFor()
    await click('Home')
  }
  console.log('Sample, history, comparison, mobile and export passed.')
  if (!live) {
    // Simulate one dropped connection and compare the retried file bytes.
    const uploads = []
    await p.route('**/status', (r) => r.fulfill({ json: { live: true } }))
    await p.route('**/api/transcribe', async (route) => {
      const req = route.request()
      const form = await new Response(req.postDataBuffer(), {
        headers: { 'content-type': req.headers()['content-type'] },
      }).formData()
      uploads.push(Buffer.from(await form.get('file').arrayBuffer()))
      if (uploads.length === 1) return route.abort()
      await route.fulfill({ json: { text: 'மாதம் பத்தாயிரம் ரூபாய்' } })
    })
    await p.setViewportSize({ width: 375, height: 812 })
    await p.reload()
    await click(/Wage settlement/)
    await click('Record answer')
    await p.getByText('Stop', { exact: true }).waitFor()
    await snap('mobile-recording')
    await p.waitForTimeout(600)
    await click('Stop')
    await click('Retry upload')
    await p.locator('textarea').waitFor()
    assert.ok(uploads[0].length > 0)
    assert.deepEqual(uploads[0], uploads[1])
    assert.equal(
      await p.locator('textarea').inputValue(),
      'மாதம் பத்தாயிரம் ரூபாய்',
    )
    console.log('Failed upload recovered without another recording.')
  }
  if (live && !tamilComparison) {
    await click('Upload agreement')
    await p
      .locator('input[type=file]')
      .setInputFiles('output/pdf/Sample-Wage-Settlement.pdf')
    const waiting = p.waitForResponse('**/api/analyse', { timeout: 120000 })
    await click('Analyse agreement')
    const analysis = await (await waiting).json()
    if (!analysis.clauses) throw Error(analysis.error)
    console.log(
      'Analysed clauses',
      analysis.clauses.map((c) => [c.title, c.page, !!c.schedule]),
    )
    const index = analysis.clauses.findIndex((c) => c.schedule)
    assert(index >= 0)
    await p.locator('aside button').nth(index).click()
    await p.waitForSelector('.page-img span')
    await snap('live-pdf')
    const spoken = p.waitForResponse('**/api/speak', { timeout: 60000 })
    await click('Listen to question')
    assert.equal((await spoken).status(), 200)
    await click('Record answer')
    await p.getByText('Stop', { exact: true }).waitFor()
    await p.waitForTimeout(3900)
    await click('Stop')
    await p.locator('textarea').waitFor({ timeout: 30000 })
    console.log(
      'Synthetic transcript',
      await p.locator('textarea').inputValue(),
    )
    await click('Check answer')
    await p
      .getByText('₹12,000', { exact: true })
      .first()
      .waitFor({ timeout: 60000 })
    await snap('live-result')
    await p.getByText('Different from draft', { exact: true }).first().waitFor()
    await click('Try again')
    await click('Type answer')
    await p
      .locator('textarea')
      .fill('எனக்கு ஆறு மாதங்களுக்கு மாதம் பன்னிரண்டாயிரம் ரூபாய் கிடைக்கும்.')
    await click('Check answer')
    await p
      .getByText('Clarified', { exact: true })
      .first()
      .waitFor({ timeout: 60000 })
    await click('Ask a question')
    await click('Type question')
    await p.locator('textarea').fill('மொத்தத் தொகை என்ன?')
    await click('Ask question')
    await p.locator('.chat').waitFor({ timeout: 60000 })
    await snap('live-chat')
    await click('Report')
    await snap('live-report')
    console.log('Live PDF, Tamil speech, retry, follow-up and report passed.')
    if (process.argv.includes('--compare')) {
      p.once('dialog', (d) => d.accept())
      await click('Compare')
      await p.locator('header select').selectOption('hi')
      await p
        .locator('input[type=file]')
        .first()
        .setInputFiles('public/settlement.png')
      await p
        .locator('input[type=file]')
        .last()
        .setInputFiles('output/pdf/Sample-Wage-Settlement.pdf')
      const result = p.waitForResponse('**/api/diff', { timeout: 240000 })
      await p.getByLabel('Mask identifiers before analysis').uncheck()
      const ocr = p.waitForResponse('**/api/read', { timeout: 120000 })
      await click('Compare files')
      const scan = await (await ocr).json()
      assert.match(scan.text || scan.error, /60,000/)
      const pairs = await (await result).json()
      assert.ok(
        pairs.some(
          (c) =>
            c.state === 'Changed' &&
            c.before.quote.includes('60,000') &&
            c.after.quote.includes('72,000'),
        ),
      )
      await snap('live-compare')
      console.log('Live image OCR, Hindi and uploaded-file comparison passed.')
    }
  }
  if (tamilComparison || (live && process.argv.includes('--compare'))) {
    if (tamilComparison) await click('Compare')
    else await click('Start over')
    await p.locator('header select').selectOption('ta')
    const files = p.locator('input[type=file]')
    await files.first().setInputFiles('output/pdf/Sample-Wage-Settlement.pdf')
    await files
      .last()
      .setInputFiles('output/pdf/Sample-Wage-Settlement-Revised.pdf')
    const comparison = p.waitForResponse(
      (response) =>
        response.url().endsWith('/api/diff') ||
        (response.url().endsWith('/api/analyse') && !response.ok()),
      { timeout: 240000 },
    )
    await click('Compare files')
    const rows = await (await comparison).json()
    if (rows.error) throw Error(rows.error)
    console.log(rows.map((r) => [r.state, r.before?.title, r.after?.title]))
    const changes = rows.filter((r) => r.state !== 'Unchanged')
    assert.equal(changes.length, 4)
    assert.ok(
      changes.some(
        (r) =>
          r.state === 'Changed' &&
          r.before.quote.includes('72,000') &&
          r.after.quote.includes('80,000'),
      ),
    )
    assert.ok(
      changes.some(
        (r) =>
          r.state === 'Changed' &&
          r.before.quote.includes('5 January') &&
          r.after.quote.includes('10 January'),
      ),
    )
    assert.ok(
      changes.some(
        (r) =>
          r.state === 'Removed' && r.before.quote.includes('transfer receipt'),
      ),
    )
    assert.ok(
      changes.some(
        (r) => r.state === 'Added' && r.after.quote.includes('₹500'),
      ),
    )
    assert.ok(
      rows.some(
        (r) =>
          r.state === 'Unchanged' &&
          r.before.quote.includes('outside the settlement') &&
          r.before.quote === r.after.quote,
      ),
    )
    await p.getByRole('heading', { name: '4 differences' }).waitFor()
    assert.equal(await p.locator('article p[lang="ta"]').count(), 4)
    await snap('live-compare-tamil')
    console.log(
      'Tamil PDF comparison passed with four changes and unchanged exclusions.',
    )
  }
  assert.deepEqual(errors, [])
} catch (error) {
  await p?.screenshot({ path: '.recording/failure.png', fullPage: true })
  throw error
} finally {
  await browser?.close()
  server.close()
}
