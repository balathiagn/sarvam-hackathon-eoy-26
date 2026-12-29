import { Present } from './present'
import { tr, setInterface } from './translate'
import { Globe2 } from 'lucide-react'
import { masking } from './privacy'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig, motion } from 'motion/react'
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeftRight,
  UploadCloud,
  Banknote,
  Building2,
  BriefcaseBusiness,
  HandCoins,
  Handshake,
  Play,
  ShieldCheck,
  Moon,
  Sun,
  Languages,
  ChevronDown,
  Trash2,
  FileText,
  Clock3,
  Phone,
  Lock,
  HelpCircle,
} from 'lucide-react'
import { Button, Logo, Modal, Busy } from './ui'
import { Illustration } from './art'
import {
  stats,
  saved,
  persist,
  forget,
  type Lang,
  languages,
  type Review,
  type Pair,
  request,
  money,
} from './model'
import { library, sample } from './library'
import { analyseFile, validFile } from './document'
import { Report, Workspace } from './workspace'
import { Brief, documents } from './brief'
import { exampleChanges } from './insights'
import './style.css'
import './features.css'

const icons = [Banknote, Building2, BriefcaseBusiness, HandCoins, Handshake]
const navigation = { home: 'Home', library: 'My reviews', compare: 'Compare' }
type Section = keyof typeof navigation | 'review' | 'report'
const choose = (lang: Lang, set: (x: Lang) => void, disabled = false) => (
  <label className="select">
    <Languages />
    <select
      aria-label={tr('Review language')}
      title={tr('Voice language')}
      value={lang}
      disabled={disabled}
      onChange={(e) => set(e.target.value as Lang)}
    >
      {Object.entries(languages).map(([id, t]) => (
        <option key={id} value={id}>
          {t}
        </option>
      ))}
    </select>
    <ChevronDown />
  </label>
)
function preference(key: string, value?: string) {
  try {
    if (value !== undefined) localStorage.setItem(key, value)
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function App() {
  const [view, show] = useState<Section>('home'),
    [live, connect] = useState(false),
    [locked, lock] = useState(false)
  const [lang, language] = useState<Lang>(() => {
      const saved = preference('lang')
      return saved && Object.hasOwn(languages, saved) ? (saved as Lang) : 'ta'
    }),
    [dark, theme] = useState(() => preference('theme') === 'dark')
  const [dialog, popup] = useState(''),
    [drag, dragging] = useState(false),
    [data, setData] = useState<Review[]>([]),
    [active, setReview] = useState<Review>()
  const [notice, notify] = useState(''),
    [pending, file] = useState<File>(),
    [deleting, remove] = useState<Review>()
  const [preview, setPreview] = useState(false)
  const [interfaceCode, setCode] = useState<Lang>('en')
  async function switchInterface(code: Lang) {
    try {
      if (await setInterface(code)) {
        setCode(code)
        preference('ui', code)
        popup('')
      }
    } catch {
      notify('Could not load this language. Try again.')
    }
  }
  useEffect(() => {
    const selected = preference('ui')
    if (selected && selected !== 'en' && Object.hasOwn(languages, selected))
      void switchInterface(selected as Lang)
  }, [])
  const [writing, setWriting] = useState(0)
  useEffect(() => {
    fetch('/status')
      .then((r) => r.json())
      .then((s) => connect(s.live))
      .catch(() =>
        notify('Server unavailable. You can still open saved reviews.'),
      )
    saved()
      .then((items) => setData(items.sort((a, b) => b.updated - a.updated)))
      .catch(() => notify('Browser storage blocked. Session only.'))
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    preference('theme', dark ? 'dark' : 'light')
  }, [dark])
  useEffect(() => {
    preference('lang', lang)
  }, [lang])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view])
  const kept = !!data.find((x) => x.id === active?.id)
  function go(next: Section) {
    if (locked) return
    if (view === 'review' || view === 'report') {
      if (
        !kept &&
        (active?.ledger ||
          active?.clauses.some(
            (c) =>
              c.attempts?.length ||
              c.practice?.length ||
              c.chat?.length ||
              c.note ||
              c.flagged,
          )) &&
        !confirm(
          tr(
            'Leave this unsaved review? Your answers, pins and notes will be lost.',
          ),
        )
      )
        return
      setReview(undefined)
    }
    notify('')
    setPreview(false)
    show(next)
  }
  function open(r: Review) {
    notify('')
    file(undefined)
    setReview(r)
    language(r.lang)
    show('review')
    popup('')
  }
  function store(item: Review) {
    setData((items) => [item, ...items.filter((x) => x.id !== item.id)])
    setWriting((n) => n + 1)
    persist(item)
      .catch(() => {
        setData((items) => items.filter((x) => x.id !== item.id))
        notify('Save failed. Check browser storage. This review is still open.')
      })
      .finally(() => setWriting((n) => n - 1))
  }
  function update(r: Review) {
    const item = { ...r, updated: Date.now() }
    setReview(item)
    if (kept) store(item)
  }
  async function erase(r: Review) {
    try {
      await forget(r.id)
      setData((items) => items.filter((x) => x.id !== r.id))
      remove(undefined)
      popup('')
    } catch {
      popup('')
      notify('Could not delete this review. Check browser storage.')
    }
  }
  const upload = (f?: File) => {
    file(f)
    popup('upload')
  }
  const rows = (limit: number) => (
    <div className="history">
      {data.slice(0, limit).map((r) => (
        <article key={r.id}>
          <span className="filetile">
            <FileText />
          </span>
          <button onClick={() => open(r)}>
            <b>{tr(r.title)}</b>
            <small>
              {languages[r.lang]} ·{' '}
              {new Date(r.updated).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </small>
          </button>
          <span className="tag">
            {r.clauses.length - stats(r).unseen}
            {tr(' of ')}
            {r.clauses.length}
            {tr(' reviewed')}
          </span>
          <Button
            className="icon"
            kind="ghost"
            onClick={() => remove(r)}
            aria-label={tr('Delete ') + r.title}
          >
            <Trash2 />
          </Button>
          <Button
            className="icon"
            kind="ghost"
            aria-label={tr('Resume ') + r.title}
            onClick={() => open(r)}
          >
            <ArrowRight />
          </Button>
        </article>
      ))}
    </div>
  )
  const langPicker = choose(
    lang,
    language,
    view === 'review' || view === 'report' || locked,
  )
  return (
    <MotionConfig reducedMotion="user">
      <header>
        <div className="shell nav">
          <button
            aria-label={tr('Samjhauta home')}
            disabled={locked}
            onClick={() => go('home')}
          >
            <Logo />
          </button>
          <nav>
            {(Object.keys(navigation) as (keyof typeof navigation)[]).map(
              (key) => (
                <button
                  key={key}
                  disabled={locked}
                  aria-current={key === view ? 'page' : undefined}
                  onClick={() => go(key)}
                >
                  {tr(navigation[key])}
                </button>
              ),
            )}
          </nav>
          <div className="line options">
            {langPicker}
            <Button
              kind="ghost"
              className="icon"
              title={tr('Interface language')}
              aria-label={tr('Interface language')}
              onClick={() => popup('interface')}
            >
              <Globe2 />
            </Button>
            <Button
              className="icon"
              kind="ghost"
              aria-label={dark ? tr('Light theme') : tr('Dark theme')}
              onClick={() => theme(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
            <Button
              className="icon"
              kind="ghost"
              aria-label={tr('Help and privacy')}
              onClick={() => popup('help')}
            >
              <HelpCircle />
            </Button>
          </div>
        </div>
      </header>
      {notice && (
        <div className="shell error" role="alert">
          {tr(notice)}
        </div>
      )}
      {view === 'home' && (
        <main className="shell">
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={'hero ' + (drag ? 'drag' : '')}
            onDragOver={(e) => {
              e.preventDefault()
              dragging(true)
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node))
                dragging(false)
            }}
            onDrop={(e) => {
              e.preventDefault()
              dragging(false)
              upload(e.dataTransfer.files[0])
            }}
          >
            <div className="hero-copy">
              <div className="eyebrow">
                <span className="wave-logo">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>{' '}
                {tr('Voice-guided agreement review')}
              </div>
              <h1>
                {interfaceCode === 'en'
                  ? tr('Understand')
                  : tr('before you sign.')}
                <br />
                <em>
                  {interfaceCode === 'en'
                    ? tr('before you sign.')
                    : tr('Understand')}
                </em>
              </h1>
              <p>
                {tr(
                  'Read the key clauses, explain them in your own words and hear what you may have missed.',
                )}
              </p>
              <div className="line wrap">
                <Button kind="solid" onClick={() => upload()}>
                  <UploadCloud />
                  {tr('Upload agreement')}
                </Button>
                <Button className="demo" onClick={() => popup('demo')}>
                  <Play />
                  {tr('Play Tamil demo')}
                </Button>
              </div>
              <small>
                {drag
                  ? tr('Drop your agreement here')
                  : tr('Or drop a PDF, JPG or PNG here · Up to 8 MB')}
              </small>
              <Present
                lang={lang}
                review={() => open(sample(0, lang))}
                compare={() => {
                  go('compare')
                  setPreview(true)
                }}
              />
            </div>
            <Illustration />
          </motion.div>
          <button
            className="launch"
            onClick={() => {
              go('compare')
              setPreview(true)
            }}
          >
            <span className="launch-art" aria-hidden="true">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <i key={n} />
              ))}
            </span>
            <span>
              <strong>{tr('More money, smaller payments?')}</strong>
              <small>
                {tr('Hear what changed between two wage drafts · 11 languages')}
              </small>
            </span>
            <span className="line">
              {tr('Explore changes ')}
              <ArrowRight />
            </span>
          </button>
          <div className="split section-head">
            <h2>{tr('Try a sample agreement')}</h2>
            <span className="muted">{tr('Fictional documents')}</span>
          </div>
          <div className="samples">
            {icons.map((Icon, i) => (
              <button key={i} onClick={() => open(sample(i, lang))}>
                <div className="split">
                  <span className={'tile tint' + i}>
                    <Icon />
                  </span>
                  <ArrowUpRight />
                </div>
                <strong>{tr(library[i][0])}</strong>
                <small>{tr(library[i][1])}</small>
              </button>
            ))}
          </div>
          {data.length > 0 && (
            <>
              <div className="split section-head">
                <h2>{tr('Recent reviews')}</h2>
                <Button kind="ghost" onClick={() => go('library')}>
                  {tr('View all ')}
                  <ArrowRight />
                </Button>
              </div>
              {rows(3)}
            </>
          )}
          <div className="strip">
            <ShieldCheck />
            <span>
              {live
                ? tr(
                    'You choose what to save on this device. Live reviews use Sarvam AI.',
                  )
                : tr('Sample mode · Add a Sarvam key to enable live reviews.')}
            </span>
            <button onClick={() => popup('help')}>
              {tr('Privacy & help')}
            </button>
          </div>
        </main>
      )}
      {view === 'library' && (
        <main className="medium">
          <div className="split wrap">
            <h1>{tr('My reviews')}</h1>
            <Button kind="solid" onClick={() => upload()}>
              <UploadCloud />
              {tr('New review')}
            </Button>
          </div>
          <p>
            {tr(
              'Saved in this browser. Select a review to continue where you left off.',
            )}
          </p>
          {data.length ? (
            rows(data.length)
          ) : (
            <div className="panel empty">
              <Clock3 />
              <h2>{tr('No saved reviews yet')}</h2>
              <p>
                {tr(
                  'Use Save review in the workspace to keep your draft and answers.',
                )}
              </p>
              <Button onClick={() => go('home')}>{tr('Browse samples')}</Button>
            </div>
          )}
        </main>
      )}
      {view === 'compare' && (
        <Comparison
          initialExample={preview}
          lang={lang}
          live={live}
          lock={lock}
        />
      )}
      {view === 'review' && active && (
        <Workspace
          r={active}
          update={update}
          live={live}
          home={() => go('home')}
          report={() => show('report')}
          kept={kept}
          saving={writing > 0}
          save={() => (kept ? remove(active) : popup('save'))}
          setLocked={lock}
          locked={locked}
        />
      )}
      {view === 'report' && active && (
        <Report
          r={active}
          back={() => show('review')}
          open={(i) => {
            update({ ...active, index: i })
            show('review')
          }}
        />
      )}
      <footer className="shell">
        <span>
          {tr(
            'Samjhauta helps you prepare for a legal discussion. It cannot certify consent or advise you to sign.',
          )}
        </span>
        <a href="https://nalsa.gov.in/faqs/" target="_blank" rel="noreferrer">
          <Phone /> NALSA · 15100
        </a>
      </footer>
      {dialog === 'interface' && (
        <Modal title={tr('Interface language')} close={() => popup('')}>
          <div className="locale-grid">
            {Object.entries(languages).map(([code, label]) => (
              <button
                lang={code}
                key={code}
                aria-pressed={interfaceCode === code}
                onClick={() => switchInterface(code as Lang)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="note">
            {tr('Voice language')} · {languages[lang]}
          </p>
        </Modal>
      )}
      {dialog === 'demo' && (
        <Demo close={() => popup('')} open={() => open(sample(0, 'ta'))} />
      )}
      {dialog === 'upload' && (
        <Upload
          {...{ live, lang, language, open, pending, file }}
          close={() => {
            file(undefined)
            popup('')
          }}
        />
      )}
      {dialog === 'help' && (
        <Modal title={tr('Privacy & help')} close={() => popup('')}>
          <h3>{tr('Where does my data go?')}</h3>
          <p>
            {tr(
              'Live analysis sends document text or scanned pages, audio and answers to Sarvam. Use fictional or redacted drafts. The local server processes them in memory. This app does not control the provider’s retention.',
            )}
          </p>
          <h3>{tr('What stays on this device?')}</h3>
          <p>
            {tr(
              'Saving is optional. Saved reviews include the source document, transcripts and notes in this browser’s storage. Anyone with this browser profile may see them. Use My reviews to delete a saved copy. Microphone recordings are not saved with reviews.',
            )}
          </p>
          <h3>{tr('Need assistance?')}</h3>
          <p>
            {tr(
              'Review the full document and any unclear terms with a lawyer. Automated checks may omit clauses or misread speech.',
            )}
          </p>
          <Button asChild>
            <a
              href="https://nalsa.gov.in/faqs/"
              target="_blank"
              rel="noreferrer"
            >
              {tr('NALSA legal help · 15100 ')}
              <ArrowUpRight />
            </a>
          </Button>
        </Modal>
      )}
      {dialog === 'save' && active && (
        <Modal title={tr('Save on this device?')} close={() => popup('')}>
          <p>
            {tr(
              'The draft, transcripts, notes and future answers will be saved in this browser. Avoid saving on a shared device. You can delete your copy under My reviews.',
            )}
          </p>
          <Button
            kind="solid"
            onClick={() => {
              store(active)
              popup('')
            }}
          >
            {tr('Save review')}
          </Button>
        </Modal>
      )}
      {deleting && (
        <Modal
          title={tr('Delete saved review?')}
          close={() => remove(undefined)}
        >
          <p>
            {tr('This removes the saved draft and all answers for “')}
            {deleting.title}
            {tr('” from this browser.')}{' '}
            {active?.id === deleting.id &&
              'The current session stays open without saving.'}
          </p>
          <Button kind="danger" onClick={() => erase(deleting)}>
            {tr('Delete saved copy')}
          </Button>
        </Modal>
      )}
    </MotionConfig>
  )
}
function FilePick({
  label,
  file,
  select,
}: {
  label: string
  file?: File
  select: (file: File) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <button
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (e.dataTransfer.files[0]) select(e.dataTransfer.files[0])
        }}
        onClick={() => input.current?.click()}
      >
        <UploadCloud />
        <b>{tr(label)}</b>
        {file ? file.name : tr('Drop here or choose a file')}
      </button>
      <input
        type="file"
        aria-label={tr(label)}
        hidden
        ref={input}
        accept="application/pdf,image/png,image/jpeg"
        onChange={(e) => {
          if (e.target.files?.length) select(e.target.files[0])
          e.target.value = ''
        }}
      />
    </>
  )
}
async function samplePdf(i: 0 | 1) {
  const res = await fetch(documents[i])
  if (!res.ok) throw Error('Could not open the bundled PDF.')
  return new File(
    [await res.blob()],
    i ? 'Sample-Wage-Settlement-Revised.pdf' : 'Sample-Wage-Settlement.pdf',
    { type: 'application/pdf' },
  )
}
function Upload({
  live,
  lang,
  language,
  open,
  close,
  pending,
  file,
}: {
  live: boolean
  lang: Lang
  language: (l: Lang) => void
  open: (r: Review) => void
  close: () => void
  pending?: File
  file: (f: File) => void
}) {
  const [stage, set] = useState(''),
    [error, fail] = useState(''),
    [mask, protect] = useState(true),
    [source, setSource] = useState<Lang>('en')
  const ctrl = useRef(new AbortController())
  async function run() {
    if (!pending) return
    fail('')
    try {
      const { review } = await analyseFile(
        pending,
        lang,
        set,
        ctrl.current.signal,
        source,
        mask ? masking() : null,
      )
      if (!ctrl.current.signal.aborted) open(review)
    } catch (e) {
      fail((e as Error).message)
      set('')
    }
  }
  return (
    <Modal
      title={tr('Review an agreement')}
      close={() => {
        ctrl.current.abort()
        close()
      }}
    >
      {stage ? (
        <>
          <Busy label={tr(stage)} />
          <p>
            {tr('Keep this window open. Larger documents may take a minute.')}
          </p>
        </>
      ) : (
        <>
          <FilePick
            label={tr('Agreement')}
            file={pending}
            select={(f) => {
              fail('')
              file(f)
            }}
          />
          {!pending && (
            <Button
              onClick={async () => {
                try {
                  file(await samplePdf(0))
                  setSource('en')
                  fail('')
                } catch (e) {
                  fail((e as Error).message)
                }
              }}
            >
              <FileText />
              {tr('Load fictional wage PDF')}
            </Button>
          )}
          <small>
            {tr(
              'PDF, JPG or PNG · Under 8 MB · Up to 20 pages and 32,000 characters',
            )}
          </small>
          <div className="split">
            <b>{tr('Document language')}</b>
            {choose(source, setSource)}
          </div>
          <div className="split">
            <b>{tr('Voice & explanations')}</b>
            {choose(lang, language)}
          </div>
          <Privacy enabled={mask} set={protect} />
          {(!live || error || (pending && !validFile(pending))) && (
            <p className="error" role="alert">
              {!live
                ? tr('Set SARVAM_API_KEY to enable live analysis.')
                : error || 'Select a PDF or image under 8 MB.'}
            </p>
          )}
          <Button
            kind="solid"
            disabled={!live || !pending || !validFile(pending)}
            onClick={run}
          >
            {tr('Analyse agreement ')}
            <ArrowRight />
          </Button>
        </>
      )}
    </Modal>
  )
}
function Comparison({
  initialExample,
  lang,
  live,
  lock,
}: {
  initialExample: boolean
  lang: Lang
  live: boolean
  lock: (x: boolean) => void
}) {
  const [example, setExample] = useState(initialExample)
  const [one, left] = useState<File>(),
    [two, right] = useState<File>(),
    [rows, set] = useState<Pair[]>([]),
    [stage, phase] = useState(''),
    [error, fail] = useState(''),
    [mask, protect] = useState(true),
    [source, setSource] = useState<Lang>('en')
  async function loadFiles() {
    clear()
    try {
      const [a, b] = await Promise.all([samplePdf(0), samplePdf(1)])
      left(a)
      right(b)
      setSource('en')
    } catch (e) {
      fail((e as Error).message)
    }
  }
  const ctrl = useRef<AbortController | null>(null)
  useEffect(() => {
    set([])
    fail('')
  }, [lang])
  function clear() {
    set([])
    fail('')
    setExample(false)
  }
  async function run() {
    if (!one || !two) return
    clear()
    lock(true)
    const signal = (ctrl.current = new AbortController()).signal
    try {
      const redactor = mask ? masking() : null
      const a = await analyseFile(one, lang, phase, signal, source, redactor),
        b = await analyseFile(two, lang, phase, signal, source, redactor)
      phase('Matching the two sets of clauses')
      set(
        await request(
          'diff',
          {
            left: a.review.clauses,
            right: b.review.clauses,
            leftPages: a.pages,
            rightPages: b.pages,
            lang,
          },
          signal,
        ),
      )
      fail([...a.review.warnings, ...b.review.warnings].join(' '))
    } catch (e) {
      if (!signal.aborted) fail((e as Error).message)
    } finally {
      lock(false)
      phase('')
    }
  }
  return (
    <main className="medium">
      <h1>{tr('Compare agreements')}</h1>
      <p>
        {tr(
          'Check the original wording alongside a revised draft. Review all changes with a lawyer.',
        )}
      </p>
      {stage ? (
        <div className="panel split">
          <Busy label={tr(stage)} />
          <Button onClick={() => ctrl.current?.abort()}>{tr('Cancel')}</Button>
        </div>
      ) : (
        <>
          {!rows.length && !example && (
            <>
              <div className="pair files">
                <FilePick
                  label={tr('Original agreement')}
                  file={one}
                  select={left}
                />
                <FilePick
                  label={tr('Revised agreement')}
                  file={two}
                  select={right}
                />
              </div>
              <div className="line wrap">
                <b>{tr('Document language')}</b>
                {choose(source, setSource)}
              </div>
              <Privacy enabled={mask} set={protect} />
              <div className="line wrap">
                <Button
                  kind="solid"
                  disabled={!live || !one || !two}
                  onClick={run}
                >
                  <ArrowLeftRight />
                  {tr('Compare files')}
                </Button>
                <Button
                  onClick={() => {
                    clear()
                    left(undefined)
                    right(undefined)
                    setExample(true)
                  }}
                >
                  {tr('Try a sample comparison')}
                </Button>
                <Button kind="ghost" onClick={loadFiles}>
                  <FileText />
                  {tr('Load both PDFs')}
                </Button>
              </div>
            </>
          )}
          {(example || !!rows.length) && (
            <Brief
              key={lang}
              lang={lang}
              live={live}
              example={example}
              rows={example ? exampleChanges(lang) : rows}
              names={
                example
                  ? 'Wage settlement · Prepared example'
                  : one?.name + ' → ' + two?.name
              }
              clear={clear}
              load={loadFiles}
            />
          )}
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {tr(error)}
        </p>
      )}
    </main>
  )
}
function Demo({ open, close }: { open: () => void; close: () => void }) {
  const [step, set] = useState(0),
    [run, replay] = useState(0),
    [error, fail] = useState(false)
  const [example, load] = useState<{
    terms: { quote: string; monthly: number }
    question: string
    result: {
      transcript: string
      explanation: string
      monthly: number
      state: string
    }
  }>()
  const c = sample(0, 'ta').clauses[0]
  useEffect(() => {
    let cancelled = false,
      player: HTMLAudioElement
    fetch('/sample.json')
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) load(data)
      })
      .catch(() => {
        if (!cancelled) fail(true)
      })
    function play(n: number) {
      if (cancelled) return
      set(n)
      if (n === 3) return
      player = new Audio(['/ask.wav', '/reply.wav', '/clarify.wav'][n])
      player.onended = () => play(n + 1)
      player.play().catch(() => {
        if (!cancelled) fail(true)
      })
    }
    play(0)
    return () => {
      cancelled = true
      player?.pause()
    }
  }, [run])
  const end = Math.min(step, 2)
  return (
    <Modal title={tr('Wage settlement')} close={close}>
      <div className="split wrap demo-head">
        <Logo />
        <span className="note">
          {tr('Recorded Sarvam demo · Synthetic reply')}
        </span>
      </div>
      <blockquote>
        <mark>{example?.terms.quote || c.quote}</mark>
      </blockquote>
      <div className="demo-stage">
        <div className="eyebrow">
          {
            [
              tr('Samjhauta asks'),
              tr('Worker replies'),
              tr('Payment mismatch'),
            ][end]
          }
        </div>
        {step >= 2 && (
          <div className="figures">
            <div>
              {tr('Worker expects')}
              <strong>{money(example?.result.monthly)}</strong>
              {tr('per month')}
            </div>
            <div>
              {tr('Draft states')}
              <strong>{money(example?.terms.monthly)}</strong>
              {tr('per month')}
            </div>
          </div>
        )}
        <h3 lang="ta">
          {
            [
              example?.question || c.question,
              example?.result.transcript,
              example?.result.explanation || c.plain,
            ][end]
          }
        </h3>
        <p>
          {
            [
              c.askEnglish,
              'I will receive ₹60,000 each month for six months.',
              c.english,
            ][end]
          }
        </p>
      </div>
      {error && (
        <p className="error">
          {tr('Could not play the full demo. Please try again.')}
        </p>
      )}
      <div className="line wrap">
        <Button kind="solid" onClick={open}>
          {tr('Try it yourself ')}
          <ArrowRight />
        </Button>
        {(step === 3 || error) && (
          <Button
            onClick={() => {
              fail(false)
              replay(run + 1)
            }}
          >
            {tr('Replay')}
          </Button>
        )}
      </div>
    </Modal>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

function Privacy({
  enabled,
  set,
}: {
  enabled: boolean
  set: (b: boolean) => void
}) {
  return (
    <div className="experiment">
      <label className="line">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => set(e.target.checked)}
        />
        <Lock />
        {tr('Mask identifiers before analysis')}
      </label>
      <small>
        {enabled
          ? tr(
              'Scans are read locally. Detected Aadhaar, PAN, phone, email and banking identifiers are replaced before text goes to Sarvam. Masking can miss details, including names. Use redacted files.',
            )
          : tr(
              'Original text and scan images will go to Sarvam. Only continue with fictional or redacted files.',
            )}
      </small>
    </div>
  )
}
