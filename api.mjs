import { localRead } from './local-read.mjs'
import { scenario, gradeScenario } from './practice.mjs'
import express from 'express'
import multer from 'multer'
import {
  structured,
  key,
  RecordingError,
  speak,
  hear,
  vision,
} from './sarvam.mjs'
import {
  inLanguage,
  InputError,
  analyse,
  evaluate,
  askClause,
  askDrafts,
  diff,
  languages,
} from './analysis.mjs'
const upload = multer({ limits: { fileSize: 8_000_000, files: 1, fields: 4 } })
const valid = (test, message = 'Check the supplied data and try again.') => {
  if (!test) throw new InputError(message)
}
const text = (s, max = 1500) =>
  typeof s === 'string' && !!s.trim() && s.length <= max
const clause = (c) => text(c?.quote) && text(c.title, 120) && text(c.question)
const list = (items) =>
  Array.isArray(items) &&
  items.length > 0 &&
  items.length <= 60 &&
  items.every(clause)

function validatePages(pages) {
  valid(
    Array.isArray(pages) &&
      pages.length > 0 &&
      pages.length <= 20 &&
      pages.every((p, i) => p?.page === i + 1 && typeof p.text === 'string') &&
      pages.map((p) => p.text).join('').length <= 32000,
    'Use up to 20 pages and 32,000 characters per review.',
  )
  valid(
    pages.some((p) => p.text.trim()),
    'Could not read text. Try a sharper photo.',
  )
}

export function apiRouter() {
  const router = express.Router()
  router.use(express.json({ limit: '2mb' }))
  router.post('/report', async (req, res) => {
    const { report } = await import('./report.mjs')
    const { review } = req.body
    valid(list(review?.clauses) && Object.hasOwn(languages, review.lang))
    res
      .set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="Samjhauta-review.pdf"',
      })
      .send(await report(review))
  })
  router.use((req, res, next) => {
    if (!key)
      return res.status(503).json({
        error:
          'Live reviews need SARVAM_API_KEY in .env. Restart the server after adding it. The sample library works offline.',
      })
    next()
  })
  const lang = (req) => {
    const code = req.body?.lang
    valid(
      typeof code === 'string' && Object.hasOwn(languages, code),
      'Choose a supported review language.',
    )
    return code
  }
  router.post('/read', upload.single('file'), async (req, res) => {
    valid(
      ['image/png', 'image/jpeg', 'application/pdf'].includes(
        req.file?.mimetype,
      ),
      'Choose a PDF, PNG or JPEG.',
    )
    res.json({
      text:
        req.body?.privacy === 'local'
          ? await localRead(req.file.buffer, lang(req))
          : await vision(
              new Blob([req.file.buffer], { type: req.file.mimetype }),
              lang(req),
            ),
    })
  })
  router.post('/transcribe', upload.single('file'), async (req, res) => {
    valid(req.file, 'Record your answer first.')
    res.json({
      text: await hear(
        new Blob([req.file.buffer], { type: req.file.mimetype }),
        lang(req),
      ),
    })
  })
  router.post('/speak', async (req, res) => {
    valid(text(req.body.text, 2300), 'Choose a shorter excerpt to read aloud.')
    res.type('audio/wav').send(await speak(req.body.text, lang(req)))
  })
  router.post('/analyse', async (req, res) => {
    const { pages } = req.body
    validatePages(pages)
    res.json(await analyse(pages, lang(req)))
  })
  router.post('/scenario', async (req, res) => {
    const { quote, round = 0, previous } = req.body
    valid(
      text(quote) &&
        Number.isSafeInteger(round) &&
        round >= 0 &&
        (!previous || text(previous)),
    )
    res.json(await scenario(quote, lang(req), round, previous))
  })
  router.post('/grade', async (req, res) => {
    const { quote, question, answer, paid } = req.body
    valid(
      text(quote) &&
        text(question) &&
        text(answer, 1000) &&
        (paid === undefined || Number.isInteger(paid)),
    )
    res.json(await gradeScenario(quote, question, answer, paid, lang(req)))
  })
  router.post('/explain', async (req, res) => {
    const { quote, level } = req.body
    valid(text(quote) && ['simple', 'detailed', 'example'].includes(level))
    const tone = {
      simple: 'Use a single very simple sentence with everyday words.',
      detailed:
        'Explain each stated condition, party, exception and implication explicitly in up to four short sentences. Mention important unknowns.',
      example:
        'Give a short hypothetical example introduced as an illustration. Preserve the actual terms and use no new figures, dates or penalties.',
    }[level]
    const data = await structured(
      'Explain the passage in ' +
        languages[lang(req)] +
        ' using only the original wording as evidence. Keep all conditions and amounts intact. ' +
        tone +
        ' Give JSON {"explanation":"explanation ONLY in the requested language and its native script","proof":"one exact contiguous source substring in the original language supporting this explanation"}.',
      { quote },
    )
    data.explanation = await inLanguage(data.explanation, lang(req))
    valid(
      text(data.explanation, 1500) &&
        text(data.proof) &&
        data.proof.trim().length >= 6 &&
        quote.includes(data.proof.trim()),
      'The explanation could not be linked to the source. Try again.',
    )
    res.json({ explanation: data.explanation, proof: data.proof.trim() })
  })
  router.post('/intent', async (req, res) => {
    const utterance = req.body?.text
    valid(text(utterance))
    const { action } = await structured(
      'Classify one multilingual utterance during a spoken review. Return {"action":"next|previous|repeat|explain|simple|detailed|example|question|answer|stop"}. Commands like go to next term, simplify this (simple), give more detail (detailed), give an example (example) or stop listening are actions. A request about what a clause says is question. A statement responding to the reviewer is answer. A time phrase like next six months or அடுத்த 6 மாதமும் is NOT a navigation command. Statements about money and dates are answers. Select one word.',
      { utterance },
      100,
    )
    if (
      ['next', 'previous', 'repeat', 'stop'].includes(action) &&
      /[\p{N}₹]/u.test(utterance)
    )
      return res.json({ action: 'answer' })
    res.json({
      action: [
        'next',
        'previous',
        'repeat',
        'explain',
        'simple',
        'detailed',
        'example',
        'question',
        'answer',
        'stop',
      ].includes(action)
        ? action
        : 'repeat',
    })
  })
  router.post('/answer', async (req, res) => {
    const { item, answer, history } = req.body
    valid(
      clause(item) && text(answer, 1000) && Array.isArray(history),
      'Give a brief answer in your own words.',
    )
    res.json(await evaluate(item, answer, history, lang(req)))
  })
  router.post('/ask', async (req, res) => {
    const { item, query, conversation } = req.body
    valid(clause(item) && text(query, 1000) && Array.isArray(conversation))
    res.json(await askClause(item, query, conversation, lang(req)))
  })
  router.post('/ask-drafts', async (req, res) => {
    const { passages, query } = req.body
    valid(
      text(query, 1000) &&
        Array.isArray(passages) &&
        passages.length > 0 &&
        passages.length <= 120 &&
        passages.every(
          (p) => text(p?.quote) && ['Original', 'Revised'].includes(p.draft),
        ) &&
        passages.reduce((n, p) => n + p.quote.length, 0) <= 64000,
    )
    res.json(
      await askDrafts(passages, query, lang(req), req.body.scenario === true),
    )
  })
  router.post('/diff', async (req, res) => {
    const { left, right, leftPages, rightPages } = req.body
    valid(list(left) && list(right))
    validatePages(leftPages)
    validatePages(rightPages)
    res.json(await diff(left, right, lang(req), { leftPages, rightPages }))
  })
  router.use((err, req, res, next) => {
    if (err instanceof InputError || err instanceof RecordingError)
      return res.status(400).json({ error: err.message })
    if (err instanceof multer.MulterError || err.status === 413)
      return res
        .status(413)
        .json({ error: 'The upload is too large. Use a file under 8 MB.' })
    const msg = err.message || ''
    const detail =
      msg.includes('401') || msg.includes('403')
        ? 'Check your Sarvam key and model access.'
        : msg.includes('429')
          ? 'Sarvam is busy or the rate limit was reached. Try in a minute.'
          : req.path === '/report'
            ? 'PDF export requires Google Chrome on the server. You can also print the report.'
            : 'Could not finish this step. Check the connection and retry.'
    res.status(502).json({ error: detail })
  })
  return router
}
