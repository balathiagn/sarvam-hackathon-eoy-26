import { server } from '../server.mjs'
import { chromium } from 'playwright-core'
import { readFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('.recording', { recursive: true })
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const url = 'http://127.0.0.1:' + server.address().port
let p, browser
try {
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--mute-audio'],
  })
  p = await browser.newPage({ viewport: { width: 1440, height: 920 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(9000)
  const click = (name, where = p) =>
    where
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  const dialog = p.locator('dialog')
  const shot = async (name) => {
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: '.recording/last-' + name + '.png' })
  }
  const download = async (label) => {
    const event = p.waitForEvent('download')
    await click(label, dialog)
    return readFile(await (await event).path())
  }
  await p.goto(url)
  await p.locator('.present-link').waitFor()
  await shot('home')
  await click('Presentation mode')
  await dialog.getByText('₹60,000', { exact: true }).waitFor()
  if (
    await dialog
      .getByRole('button', { name: 'Full screen', exact: true })
      .count()
  ) {
    await click('Full screen', dialog)
    await click('Exit full screen', dialog)
  }
  await shot('intro')
  await p.keyboard.press('ArrowRight')
  await p.waitForFunction(
    () => document.querySelector('.stage video')?.currentTime > 0,
  )
  await click('Next', dialog)
  await dialog.getByRole('slider').press('End')
  await shot('impact')
  await dialog.getByText('₹80,000', { exact: true }).first().waitFor()
  await click('Next', dialog)
  await dialog.locator('select').selectOption('gu')
  await p.waitForFunction(
    () =>
      document.querySelector('.stage audio')?.src.includes('gu0.mp3') &&
      document.querySelector('.stage audio').currentTime > 0,
  )
  await click('Late payment', dialog)
  await p.waitForFunction(() =>
    document.querySelector('.stage audio')?.src.includes('gu3.mp3'),
  )
  await shot('language')
  await click('Next', dialog)
  await click('₹0', dialog)
  await dialog.getByText('Look again at the wording').waitFor()
  await click('₹500', dialog)
  await dialog.getByText('Matches the draft').waitFor()
  await click('Next', dialog)
  await click('Start a voice review', dialog)
  await p.locator('.review-tools').waitFor()
  await shot('review')
  await click('Payments')
  await dialog.getByLabel('First due date').fill('2024-01-31')
  await click('Start tracking')
  await click('Add payment 1')
  await dialog.getByLabel('Amount received').fill('4000')
  await dialog
    .locator('input[type=file]')
    .setInputFiles('public/settlement.png')
  await click('Record payment')
  assert.match(await dialog.innerText(), /₹56,000/)
  const csv = await download('Export history')
  assert.match(csv.toString(), /1,2024-01-31,10000,4000,6000,Overdue/)
  assert.match(csv.toString(), /2,2024-02-29/)
  await shot('tracker')
  await click('Close')
  await click('Save review')
  await click('Save review', dialog)
  await p.getByText('Saved', { exact: true }).waitFor()
  await p.reload()
  await click('My reviews')
  await click(/Resume Wage/)
  await click('Payments')
  assert.deepEqual(
    await download('Receipt'),
    await readFile('public/settlement.png'),
  )
  await click('Remove payment')
  await click('Delete entry and receipt')
  await dialog.getByText('No payments yet.').waitFor()
  await click('Close')
  await click('Home')
  console.log(
    'Six slides, keyboard, full screen, recorded video, Gujarati voice, receipt persistence and ledger arithmetic passed.',
  )
  const fixture = await browser.newPage()
  await fixture.setContent(
    '<p>Fictional test only. PAN ABCDF1234X. Email person@example.org. Bank account 987654321012345. The employer will pay the worker ₹60,000.</p>',
  )
  const bytes = await fixture.pdf()
  await fixture.close()
  let masked = ''
  await p.route('**/status', (r) => r.fulfill({ json: { live: true } }))
  await p.route('**/api/analyse', (r) => {
    masked = r.request().postDataJSON().pages[0].text
    return r.fulfill({
      json: {
        title: 'Test',
        kind: 'Other',
        clauses: [
          {
            id: '1',
            title: 'Amount',
            quote: masked,
            question: 'How much?',
            askEnglish: 'How much?',
            plain: 'Test',
            english: 'Test',
            lawyer: 'What date?',
            page: 1,
            category: 'Payment',
          },
        ],
        warnings: [],
      },
    })
  })
  await p.reload()
  await click('Upload agreement')
  await p
    .locator('input[type=file]')
    .setInputFiles({
      name: 'sample.pdf',
      mimeType: 'application/pdf',
      buffer: bytes,
    })
  await click('Analyse agreement')
  await p.locator('.review-tools').waitFor()
  assert.doesNotMatch(masked, /ABCDF|987654|example.org/)
  assert.match(masked, /\[PAN /)
  assert.match(masked, /\[email /)
  assert.match(masked, /\[bank /)
  await p.getByText('Masked text', { exact: true }).waitFor()
  console.log(
    'Protected upload removed identifiers before the browser sent the analysis request.',
  )
  await click('Home')
  await p.setViewportSize({ width: 375, height: 812 })
  await click('Presentation mode')
  for (let i = 0; i < 6; i++) {
    const width = await dialog.evaluate((el) =>
      Math.max(
        el.scrollWidth - el.clientWidth,
        el.querySelector('.stage').scrollWidth -
          el.querySelector('.stage').clientWidth,
      ),
    )
    assert.ok(width < 2, 'Mobile overflow on slide ' + (i + 1) + ' · ' + width)
    if (i < 5) await click('Next', dialog)
  }
  await click('Close')
  console.log('Presentation fits the mobile viewport.')
  assert.deepEqual(errors, [])
} catch (e) {
  if (p)
    await p.screenshot({
      path: '.recording/extended-error.png',
      fullPage: true,
    })
  throw e
} finally {
  await browser?.close()
  server.close()
}
