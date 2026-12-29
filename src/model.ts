import type { Ledger } from './payments'
import { masking } from './privacy'
import { openDB } from 'idb'
import locales from './locales.json'
export type Lang = keyof typeof locales
export const languages = Object.fromEntries(
  Object.entries(locales).map(([code, [, name]]) => [code, name]),
) as Record<Lang, string>
type Pack = Omit<typeof import('./translations/te.json'), 'samples'> & {
  samples: Record<string, string>
}
const packs = import.meta.glob<Pack>('./translations/*.json', {
  eager: true,
  import: 'default',
})
export function pack(lang: Lang): Pack | undefined {
  return packs['./translations/' + lang + '.json']
}
export type State = 'consistent' | 'different' | 'unclear'
export type Attempt = {
  question?: string
  answer: string
  state: State
  feedback: string
  follow?: string
  monthly?: number
  total?: number
  months?: number | null
}
export type Chat = { query: string; answer: string; quote: string }
export type Clause = {
  flagged?: boolean
  note?: string
  id: string
  title: string
  category: string
  page: number
  quote: string
  plain: string
  english: string
  question: string
  askEnglish: string
  lawyer: string
  party?: string
  dates?: string
  amounts?: string
  schedule?: { monthly: number; months: number; total: number }
  practice?: Attempt[]
  attempts?: Attempt[]
  chat?: Chat[]
}
export type Review = {
  id: string
  title: string
  kind: string
  lang: Lang
  created: number
  updated: number
  index: number
  clauses: Clause[]
  warnings: string[]
  file?: File
  masked?: boolean
  ledger?: Ledger
  sample?: number
  pages?: number
}
type ComparedPassage = Pick<Clause, 'title' | 'quote' | 'page'> &
  Partial<Pick<Clause, 'plain' | 'schedule' | 'lawyer'>>
export type Pair = {
  before?: ComparedPassage
  after?: ComparedPassage
  state: 'Changed' | 'Unchanged' | 'Removed' | 'Added'
  summary?: string
  clip?: string
}
export const local = (lang: Lang, en: string, ta: string, hi: string) =>
  lang === 'ta' ? ta : lang === 'hi' ? hi : pack(lang)?.samples[en] || en
export const money = (n?: number) =>
  n == null ? 'Unclear' : '₹' + n.toLocaleString('en-IN')
export const latest = (c: Clause) => c.attempts?.at(-1)
export const stats = (r: Review) => {
  const count = { matched: 0, clarified: 0, open: 0, unseen: 0 }
  for (const c of r.clauses) {
    const last = latest(c)
    if (!last) count.unseen++
    else if (last.state !== 'consistent') count.open++
    else if (c.attempts?.some((a) => a.state !== 'consistent'))
      count.clarified++
    else count.matched++
  }
  return count
}
export const strip = (r: Review) => ({
  ...r,
  file: undefined,
  ledger: undefined,
})
let db: ReturnType<typeof openDB> | undefined
const store = () =>
  (db ??= openDB('samjhauta', 1, {
    upgrade(db) {
      db.createObjectStore('reviews', { keyPath: 'id' })
    },
  }))
export const saved = async () =>
  (await (await store()).getAll('reviews')) as Review[]
export const persist = async (r: Review) => {
  await (await store()).put('reviews', r)
}
export const forget = async (id: string) => {
  await (await store()).delete('reviews', id)
}
export async function request<T = any>(
  path: string,
  body: any,
  signal?: AbortSignal,
): Promise<T> {
  const isForm = body instanceof FormData
  const redact = masking()
  const r = await fetch('/api/' + path, {
    method: 'POST',
    body: isForm
      ? body
      : JSON.stringify(body, (key, value) =>
          typeof value === 'string' &&
          (['query', 'answer', 'utterance'].includes(key) ||
            (path === 'intent' && key === 'text')) &&
          path !== 'report'
            ? redact(value).text
            : value,
        ),
    headers: isForm ? {} : { 'Content-Type': 'application/json' },
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(120000)])
      : AbortSignal.timeout(120000),
  }).catch((e) => {
    if (e.name === 'AbortError') throw e
    throw Error(
      e.name === 'TimeoutError'
        ? 'This step timed out. Try again.'
        : 'Cannot reach the local server. Check that Samjhauta is running and retry.',
    )
  })
  if (!r.ok)
    throw Error(
      (await r.json().catch(() => null))?.error ||
        'Connection failed. Please try again.',
    )
  if (path === 'report' || path === 'speak') return (await r.blob()) as T
  return r.json()
}
export function audioForm(file: Blob, lang: Lang) {
  const form = new FormData()
  form.set('lang', lang)
  form.set('file', file)
  return form
}
export function makeReview(data: Partial<Review>, lang: Lang): Review {
  const now = Date.now()
  return {
    title: 'Draft',
    kind: 'Agreement',
    clauses: [],
    warnings: [],
    ...data,
    lang,
    id: crypto.randomUUID(),
    index: 0,
    created: now,
    updated: now,
  }
}
export function keyFacts(c: Clause) {
  return [c.party, c.amounts, c.dates].filter(
    (s) => s && s !== 'N/A' && s !== 'None',
  )
}

// Construct export copies without changing any saved review or the current lesson.
export function forExport(
  r: Review,
  privateDetails: boolean,
): Review & { withoutResponses?: boolean } {
  const base = strip(r)
  return privateDetails
    ? base
    : {
        ...base,
        withoutResponses: true,
        clauses: r.clauses.map(({ attempts, practice, chat, note, ...c }) => c),
      }
}
export function questionsFor(r: Review, notes = false) {
  const selected = r.clauses.filter(
    (c) =>
      c.flagged ||
      c.note?.trim() ||
      (latest(c) && latest(c)?.state !== 'consistent'),
  )
  const list = selected.length ? selected : r.clauses
  return [
    r.title + ' · Questions for a lawyer',
    ...list.map((c, i) =>
      [
        String(i + 1) + '. ' + c.title + ' · p. ' + c.page,
        c.lawyer,
        notes && c.note?.trim(),
      ]
        .filter(Boolean)
        .join('\n'),
    ),
  ].join('\n\n')
}
