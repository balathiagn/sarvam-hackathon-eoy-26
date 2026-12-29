import { server } from '../server.mjs'
import { chromium } from 'playwright-core'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import locales from '../src/locales.json' with { type: 'json' }
import { resolve } from 'node:path'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import sample from '../src/changes.json' with { type: 'json' }
const live = process.argv.includes('--live')
if (live && !process.env.SARVAM_API_KEY)
  throw Error('Live checks require the local key')
await mkdir('.recording', { recursive: true })
for (const i of [0, 1]) {
  const doc = await getDocument(
    'output/pdf/Sample-Wage-Settlement' + (i ? '-Revised' : '') + '.pdf',
  ).promise
  const page = await doc.getPage(1)
  const text = (await page.getTextContent()).items
    .map((it) => it.str)
    .join(' ')
    .replace(/\s+/g, ' ')
  for (const row of sample) {
    const quote = row.same || (i ? row.after : row.before)
    if (quote) assert.ok(text.includes(quote), quote)
  }
  await doc.destroy()
}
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
  p = await browser.newPage({ viewport: { width: 1300, height: 890 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(10000)
  const click = (name) =>
    p
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  const ok = async () =>
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      'viewport overflow',
    )
  const language = (code) => p.locator('header select').selectOption(code)
  const get = async (name) => {
    const dl = p.waitForEvent('download', { timeout: 35000 })
    await click(name)
    const f = await dl
    const path = '.recording/' + f.suggestedFilename()
    await f.saveAs(path)
    return path
  }
  await p.goto(url)
  await click(/Explore changes/)
  assert.equal(await p.locator('.comparison').count(), 4)
  await p.locator('#month').press('End')
  await p.getByText('+₹8,000', { exact: true }).last().waitFor()
  assert.ok(
    (await readFile(await get('Save 8 tentative dates'), 'utf8')).includes(
      '20270810',
    ),
  )
  assert.ok((await readFile(await get('Save brief'), 'utf8')).includes('₹500'))
  await click('Unchanged 3')
  await p.getByRole('searchbox').fill('exclusions')
  assert.equal(await p.locator('.comparison').count(), 1)
  await p.getByRole('searchbox').fill('')
  await click('Differences 4')
  await p.setViewportSize({ width: 375, height: 812 })
  for (const code of Object.keys(locales)) {
    await language(code)
    await p
      .locator('article p[lang="' + code + '"]')
      .first()
      .waitFor()
    await ok()
    await click('Play all changes')
    await p.waitForFunction(
      (c) =>
        document
          .querySelector('dialog audio')
          ?.src.includes('/brief/' + c + '0.mp3') &&
        document.querySelector('dialog audio').currentTime > 0,
      code,
    )
    await click('0.8×')
    await click('Next track')
    await p.waitForFunction(
      () =>
        document.querySelector('audio')?.playbackRate === 0.8 &&
        document.querySelector('audio')?.currentTime > 0,
    )
    if (code === 'ta') {
      await p.screenshot({ path: '.recording/player-mobile.png' })
      await p.locator('audio').evaluate((a) => {
        a.currentTime = a.duration - 0.06
      })
      await p.waitForFunction(() =>
        document.querySelector('audio')?.src.includes('ta2.mp3'),
      )
    }
    await click('Close')
    await click('Check yourself')
    await p.locator('dialog h3[lang="' + code + '"]').waitFor()
    await ok()
    await click('Close')
  }
  console.log(
    'All eleven languages played with captions, speed, navigation and mobile layout.',
  )
  await language('ta')
  await click('Check yourself')
  for (const i of [0, 2, 0, 1, 1]) {
    await p.locator('.choices button').nth(i).click()
    await p.locator('dialog .captions').waitFor()
    await p.locator('dialog button.solid').click()
    if (await p.getByText('Retry missed questions').isVisible())
      await click('Retry missed questions')
  }
  await p.getByText('All four changes reviewed').waitFor()
  await click('Back to comparison')
  await p.setViewportSize({ width: 1300, height: 890 })
  if (live) {
    await click('Ask both drafts')
    await click('Record question')
    await p.getByText('Stop', { exact: true }).waitFor()
    await p.waitForTimeout(3750)
    await click('Stop')
    await p.waitForFunction(
      () => document.querySelector('dialog textarea')?.value.length > 0,
      null,
      { timeout: 30000 },
    )
    await p
      .locator('dialog textarea')
      .fill('பணம் எட்டு நாட்கள் தாமதமாக வந்தால் என்ன ஆகும்?')
    await click('Ask question')
    await p.locator('dialog .captions p[lang="ta"]').waitFor({ timeout: 60000 })
    assert.match(
      (await p.locator('dialog .legal').allInnerTexts()).join(' '),
      /₹500/,
    )
    await p.screenshot({ path: '.recording/ask-drafts.png' })
    const voice = p.waitForResponse('**/api/speak', { timeout: 60000 })
    await click('Listen to answer')
    assert.equal((await voice).status(), 200)
    await click('Close')
    console.log(
      'Live recording, Tamil question, revised ₹500 passage and spoken answer passed.',
    )
  }
  await click('Start over')
  await click('Load both PDFs')
  await p
    .getByText('Sample-Wage-Settlement-Revised.pdf', { exact: false })
    .first()
    .waitFor()
  await click('Home')
  await click('Upload agreement')
  await click('Load fictional wage PDF')
  await p
    .getByText('Sample-Wage-Settlement.pdf', { exact: false })
    .first()
    .waitFor()
  await click('Close')
  await language('te')
  await click(/Wage settlement/)
  if (live) {
    await click('Listen to all')
    await p.waitForFunction(
      () => document.querySelector('audio')?.currentTime > 0,
      null,
      { timeout: 40000 },
    )
    await click('Close')
  }
  await click('Check my maths')
  await p.locator('#monthly').fill('౬౦,౦౦౦')
  await p
    .locator('dialog')
    .getByRole('button', { name: 'Compare', exact: true })
    .click()
  await p.getByText('That is the full amount').waitFor()
  await p
    .getByText(/₹3,60,000/)
    .first()
    .waitFor()
  await click('Try another amount')
  await p.locator('#monthly').fill('10000')
  await p
    .locator('dialog')
    .getByRole('button', { name: 'Compare', exact: true })
    .click()
  await p.getByText('Matches the monthly figure').waitFor()
  await click('Close')
  await click('Pin for lawyer')
  await click('Add note')
  await p.getByLabel('Private note').fill('Personal discussion point')
  await click('Save review')
  await p.locator('dialog').getByText('Save review', { exact: true }).click()
  await p.getByText('Saved', { exact: true }).waitFor()
  await p.reload()
  await click('My reviews')
  await click(/Resume Wage/)
  await p.getByText('Personal discussion point', { exact: true }).waitFor()
  await click('Report')
  await click('Show discussion list')
  assert.equal(await p.locator('article.report').count(), 1)
  assert.ok(
    (await readFile(await get('Save questions'), 'utf8')).includes(
      'Personal discussion point',
    ),
  )
  for (const personal of [true, false]) {
    if (!personal) await p.getByRole('checkbox').uncheck()
    const pdf = await getDocument(await get('Download PDF')).promise
    const text = []
    for (let n = 1; n <= pdf.numPages; n++)
      text.push(
        ...(await (await pdf.getPage(n)).getTextContent()).items.map(
          (x) => x.str,
        ),
      )
    assert.equal(text.join(' ').includes('Personal discussion point'), personal)
    assert.ok(/\p{Script=Telugu}/u.test(text.join(' ')))
    await pdf.destroy()
  }
  assert.ok(
    !(await readFile(await get('Save questions'), 'utf8')).includes(
      'Personal discussion point',
    ),
  )
  console.log(
    'Pins and notes, saved review, Telugu PDF, privacy exclusions, quiz retry, files, search and exports passed.',
  )
  assert.deepEqual(errors, [])
} catch (e) {
  if (p)
    await p.screenshot({ path: '.recording/feature-error.png', fullPage: true })
  throw e
} finally {
  await browser?.close()
  server.close()
}
