import { server } from '../server.mjs'
import { chromium } from 'playwright-core'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import locales from '../src/locales.json' with { type: 'json' }
await mkdir('.recording', { recursive: true })
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
let browser, p
try {
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--mute-audio'],
  })
  p = await browser.newPage({ viewport: { width: 375, height: 812 } })
  p.setDefaultTimeout(8000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('http://127.0.0.1:' + server.address().port)
  let last = 'Interface language'
  const click = (name) =>
    p.getByRole('button', { name, exact: true }).first().click()
  async function layout(code, view) {
    await p.evaluate(() => document.fonts.ready)
    const overflow = await p.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    )
    if (overflow > 1) errors.push(code + ' ' + view + ' overflow ' + overflow)
    if (code === 'ta' || code === 'ml')
      await p.screenshot({
        path: '.recording/ui-' + code + '-' + view + '.png',
        fullPage: true,
      })
  }
  for (const lang of Object.keys(locales)) {
    const labels =
      lang === 'en'
        ? {}
        : JSON.parse(await readFile('src/interface/' + lang + '.json', 'utf8'))
    const t = (k) => labels[k] || k
    await click(last)
    await p.locator('dialog [lang="' + lang + '"]').click()
    await p.locator('html[lang="' + lang + '"]').waitFor()
    last = t('Interface language')
    await p
      .getByRole('button', { name: t('Upload agreement'), exact: true })
      .waitFor()
    await layout(lang, 'home')
    await p.locator('.samples button').first().click()
    await p.locator('.review-tools').waitFor()
    await layout(lang, 'lesson')
    await click(t('Home'))
    await p.locator('.launch').click()
    await p.locator('.impact').waitFor()
    await layout(lang, 'compare')
    await click(t('Home'))
  }
  await p.reload()
  await p.locator('html[lang=or]').waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'All interface languages, persistence, lessons and comparisons passed on mobile.',
  )
} catch (e) {
  if (p)
    await p.screenshot({ path: '.recording/locale-error.png', fullPage: true })
  throw e
} finally {
  await browser?.close()
  server.close()
}
