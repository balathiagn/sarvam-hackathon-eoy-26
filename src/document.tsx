import { tr } from './translate'
import { masking, type Mask } from './privacy'
import { useState, useEffect, useRef } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  FileText,
  ScanText,
} from 'lucide-react'
import { Button, Busy } from './ui'
import {
  type Review,
  type Clause,
  type Lang,
  request,
  makeReview,
  audioForm,
} from './model'
import type { PDFPageProxy } from 'pdfjs-dist'

async function readPdf(file: File) {
  const lib = await import('pdfjs-dist')
  lib.GlobalWorkerOptions.workerSrc = (
    await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  ).default
  const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise
  return doc
}
async function strings(page: PDFPageProxy) {
  return (await page.getTextContent()).items
    .filter((i) => 'str' in i && i.str.trim())
    .map(
      (i) =>
        i as {
          str: string
          transform: number[]
          width: number
          height: number
        },
    )
}
async function draw(page: PDFPageProxy) {
  const scale = Math.min(3, 1850 / Math.max(...page.view.map(Math.abs)))
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height
  await page.render({ canvas, viewport }).promise
  return { canvas, viewport }
}
export const validFile = (f: File) =>
  ['application/pdf', 'image/png', 'image/jpeg'].includes(f.type) &&
  f.size < 8000000 &&
  f.size > 0
export async function analyseFile(
  file: File,
  lang: Lang,
  phase: (s: string) => void,
  signal: AbortSignal,
  sourceLang: Lang = 'en',
  mask: Mask | null = masking(),
) {
  if (!validFile(file)) throw Error('Choose a PDF, PNG or JPEG under 8 MB.')
  const pages: { page: number; text: string }[] = []
  let scanned = false
  const read = async (blob: Blob) => {
    scanned = true
    const form = audioForm(blob, sourceLang)
    if (mask) form.set('privacy', 'local')
    return (await request('read', form, signal)).text
  }
  phase('Reading ' + file.name)
  if (file.type === 'application/pdf') {
    const pdf = await readPdf(file)
    try {
      if (pdf.numPages > 20)
        throw Error('Choose a document of 20 pages or fewer.')
      for (let page = 1; page <= pdf.numPages; page++) {
        signal.throwIfAborted()
        const sheet = await pdf.getPage(page)
        phase('Reading page ' + page + ' of ' + pdf.numPages)
        let text = (await strings(sheet)).map((i) => i.str).join(' ')
        if (text.trim().length < 50 || text.includes('�')) {
          phase(
            (mask
              ? 'Reading locally · page '
              : 'Sarvam Vision is reading page ') +
              page +
              ' of ' +
              pdf.numPages,
          )
          const { canvas } = await draw(sheet)
          const blob = await new Promise<Blob>((ok, no) =>
            canvas.toBlob(
              (b) => (b ? ok(b) : no(Error('Could not read this page.'))),
              'image/jpeg',
              0.92,
            ),
          )
          text = await read(blob)
        }
        pages.push({ text, page })
      }
    } finally {
      await pdf.destroy()
    }
  } else {
    phase(
      mask
        ? 'Reading the image locally'
        : 'Reading the image with Sarvam Vision',
    )
    pages.push({ text: await read(file), page: 1 })
  }
  phase('Checking clauses against the source and preparing questions')
  let hidden = 0
  if (mask)
    for (const page of pages) {
      const result = mask(page.text)
      page.text = result.text
      hidden += result.count
    }
  const data = await request('analyse', { pages, lang }, signal)
  if (hidden)
    data.warnings.push(
      'Identifiers masked before analysis · ' +
        hidden +
        '. The saved copy omits the original file.',
    )
  if (scanned && mask)
    data.warnings.push(
      'Local scan. Check the source carefully for misread numbers and missing text.',
    )
  // Keep source text separate from the review saved to browser storage.
  return {
    review: makeReview(
      {
        ...data,
        file: hidden ? undefined : file,
        masked: !!hidden,
        pages: pages.length,
      },
      lang,
    ),
    pages,
  }
}
function Page({
  file,
  num,
  quote,
}: {
  file: File
  num: number
  quote: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [error, setError] = useState(''),
    [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let dead = false,
      url = ''
    const mount = ref.current!
    setError('')
    setLoaded(false)
    mount.replaceChildren()
    async function display() {
      if (file.type !== 'application/pdf') {
        const img = new Image()
        img.alt = 'Uploaded agreement'
        url = URL.createObjectURL(file)
        img.src = url
        mount.append(img)
        setLoaded(true)
        return
      }
      const pdf = await readPdf(file)
      try {
        if (dead) return
        const page = await pdf.getPage(num)
        const [{ canvas, viewport }, spans] = await Promise.all([
          draw(page),
          strings(page),
        ])
        if (dead) return
        mount.append(canvas)
        const norm = (s: string) => s.replace(/\s/g, '')
        const start = spans
          .map((s) => norm(s.str))
          .join('')
          .indexOf(norm(quote))
        if (start >= 0 && quote) {
          let offset = 0
          for (const span of spans) {
            const n = norm(span.str).length
            if (offset + n > start && offset < start + norm(quote).length) {
              const [, , , , x, y] = span.transform
              const rect = viewport.convertToViewportRectangle([
                x,
                y - span.height * 0.25,
                x + span.width,
                y + span.height * 0.85,
              ])
              const marker = document.createElement('span')
              Object.assign(marker.style, {
                left: (Math.min(rect[0], rect[2]) * 100) / viewport.width + '%',
                top: (Math.min(rect[1], rect[3]) * 100) / viewport.height + '%',
                width:
                  (Math.abs(rect[2] - rect[0]) * 100) / viewport.width + '%',
                height:
                  (Math.abs(rect[3] - rect[1]) * 100) / viewport.height + '%',
              })
              mount.append(marker)
            }
            offset += n
          }
        }
        setLoaded(true)
      } finally {
        await pdf.destroy()
      }
    }
    display().catch(() => {
      if (!dead)
        setError('Page preview unavailable. Use the source excerpt below.')
    })
    return () => {
      dead = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [file, num, quote])
  return (
    <>
      {!loaded && !error && <Busy label={tr('Loading page')} />}
      {tr(error)}
      <div className="page-img" ref={ref} />
    </>
  )
}
export function Source({ r, c }: { r: Review; c: Clause }) {
  const [num, setNum] = useState(c.page),
    [scale, setScale] = useState(100)
  useEffect(() => {
    setNum(c.page)
  }, [c.id, c.page])
  const file = r.file
  return (
    <div className="panel source">
      <div className="split">
        <span className="eyebrow">
          <FileText />
          {tr(' Original draft')}
        </span>
        {file ? (
          <div className="line">
            <Button
              kind="ghost"
              className="icon"
              aria-label={tr('Zoom out')}
              onClick={() => setScale(Math.max(100, scale - 25))}
            >
              <ZoomOut />
            </Button>
            <Button
              kind="ghost"
              className="icon"
              aria-label={tr('Zoom in')}
              onClick={() => setScale(Math.min(225, scale + 25))}
            >
              <ZoomIn />
            </Button>
          </div>
        ) : (
          <span className="tag">
            {r.masked ? tr('Masked text') : tr('Sample')}
          </span>
        )}
      </div>
      {file ? (
        <>
          <div className="paper-scroll">
            <div style={{ width: scale + '%' }}>
              <Page
                file={file}
                num={num}
                quote={num === c.page ? c.quote : ''}
              />
            </div>
          </div>
          <div className="pager">
            <Button
              kind="ghost"
              className="icon"
              disabled={num === 1}
              aria-label={tr('Previous page')}
              onClick={() => setNum(num - 1)}
            >
              <ChevronLeft />
            </Button>
            {tr('Page ')}
            {num}
            {tr(' of ')}
            {r.pages}
            <Button
              kind="ghost"
              className="icon"
              disabled={num === (r.pages || 1)}
              aria-label={tr('Next page')}
              onClick={() => setNum(num + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
          <button className="eyebrow" onClick={() => setNum(c.page)}>
            <ScanText />
            {tr(' Excerpt · page ')}
            {c.page}
          </button>
          <blockquote>
            <mark>{c.quote}</mark>
          </blockquote>
        </>
      ) : (
        <div className="paper">
          <h3>{tr(r.title)}</h3>
          {r.clauses.map((s, i) => (
            <div key={s.id}>
              <b>
                {i + 1}. {tr(s.title)}
              </b>
              <p>{s.id === c.id ? <mark>{s.quote}</mark> : s.quote}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
