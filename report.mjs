import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import { languages } from './analysis.mjs'
const esc = (str) =>
  String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
export async function report(review) {
  const font = async (name, subset) => {
    const bytes = await readFile(
      new URL(
        './node_modules/@fontsource/noto-sans-' +
          name +
          '/files/noto-sans-' +
          name +
          '-' +
          subset +
          '-400-normal.woff2',
        import.meta.url,
      ),
    )
    return (
      '@font-face{font-family:' +
      name +
      ';src:url(data:font/woff2;base64,' +
      bytes.toString('base64') +
      ') format("woff2")}'
    )
  }
  const fonts = (
    await Promise.all([
      font('tamil', 'tamil'),
      font('devanagari', 'devanagari'),
      ...'telugu kannada bengali malayalam gujarati gurmukhi oriya'
        .split(' ')
        .map((name) => font(name, name)),
    ])
  ).join('')
  const body = review.clauses
    .map((c, i) => {
      const last = c.attempts?.at(-1)
      return (
        '<article><small>PAGE ' +
        esc(c.page) +
        ' &nbsp; / &nbsp; ' +
        esc(c.category) +
        (c.flagged ? ' · PINNED' : '') +
        '</small><h2>' +
        (i + 1) +
        '. ' +
        esc(c.title) +
        '</h2><blockquote>' +
        esc(c.quote) +
        '</blockquote><p>' +
        esc(c.english) +
        '</p>' +
        (review.lang === 'en' ? '' : '<p>' + esc(c.plain) + '</p>') +
        '<b>' +
        esc(
          review.withoutResponses
            ? ''
            : last?.state === 'consistent'
              ? c.attempts.some((a) => a.state !== 'consistent')
                ? 'Clarified'
                : 'Matched'
              : last?.state === 'different'
                ? 'Different from draft'
                : last
                  ? 'Needs clarification'
                  : 'Not reviewed',
        ) +
        '</b>' +
        (last
          ? '<p>' +
            esc(last.question || c.question) +
            '<br>Answer · ' +
            esc(last.answer) +
            '<br>' +
            esc(last.feedback) +
            '</p>'
          : '') +
        (c.chat || [])
          .map(
            (item) =>
              '<p><b>' +
              esc(item.query) +
              '</b><br>' +
              esc(item.answer) +
              '</p>',
          )
          .join('') +
        (c.note ? '<p><b>My note</b> · ' + esc(c.note) + '</p>' : '') +
        '<p class="q">Ask a lawyer · ' +
        esc(c.lawyer) +
        '</p></article>'
      )
    })
    .join('')
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage()
    await page.route('**/*', (route) => route.abort())
    await page.setContent(
      '<!doctype html><meta charset="utf-8"><style>' +
        fonts +
        'body{font:11pt/1.6 Arial,tamil,devanagari,telugu,kannada,bengali,malayalam,gujarati,gurmukhi,oriya;color:#233633}h1{font:29pt Georgia,tamil,devanagari,telugu,kannada,bengali,malayalam,gujarati,gurmukhi,oriya;margin:12px 0}h2{font-size:15pt;margin:0}small,b{color:#16604c}article{break-inside:avoid;padding:17px 0;border-top:1px solid #b7d8cb;overflow-wrap:anywhere}blockquote{margin:10px 0;background:#edf5f1;border-left:3px solid #226351;padding:12px}p{margin:6px 0}.q{color:#784616}</style>' +
        '<small>SAMJHAUTA &nbsp; / &nbsp; ' +
        languages[review.lang] +
        (review.lang === 'en'
          ? ' &nbsp; / &nbsp; '
          : ' · English &nbsp; / &nbsp; ') +
        new Date().toISOString().slice(0, 10) +
        '</small><h1>' +
        esc(review.title) +
        '</h1><p>Discussion notes only. Verify all figures and source passages with a lawyer. This review does not certify consent or recommend signing.</p><p>' +
        esc((review.warnings || []).join(' ')) +
        '</p>' +
        body +
        '<p>Legal assistance in India · NALSA 15100 · nalsa.gov.in/faqs/</p>',
    )
    await page.evaluate(() => document.fonts.ready)
    return await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate:
        '<div style="font:10px Arial;color:#456458;width:100%;margin:0 16mm">Samjhauta &nbsp; / &nbsp; Private review <span style="float:right"><span class="pageNumber"></span> of <span class="totalPages"></span></span></div>',
      margin: { left: '16mm', right: '16mm', top: '16mm', bottom: '22mm' },
    })
  } finally {
    await browser.close()
  }
}
