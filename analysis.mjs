import { structured, classify, extract } from './sarvam.mjs'
import { compare, validateTerms } from './review.mjs'

import locales from './src/locales.json' with { type: 'json' }
import { readFileSync } from 'node:fs'
export const languages = Object.fromEntries(
  Object.entries(locales).map(([code, [name]]) => [code, name]),
)
const packs = Object.fromEntries(
  Object.keys(locales)
    .filter((code) => !['en', 'hi', 'ta'].includes(code))
    .map((code) => [
      code,
      JSON.parse(
        readFileSync(
          new URL('./src/translations/' + code + '.json', import.meta.url),
          'utf8',
        ),
      ),
    ]),
)
const clean = (s) =>
  typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : ''
const categories = [
  'Payment',
  'Deadline',
  'Responsibility',
  'Waiver',
  'Penalty',
  'Condition',
  'Duration',
  'Other',
]
const label = (str, fallback = '') => clean(str).slice(0, 800) || fallback
const rupees = (n) => '₹' + n.toLocaleString('en-IN')
const states = ['consistent', 'different', 'unclear']
const paymentQuestion = {
  en: 'How much is payable each month?',
  ta: 'ஒவ்வொரு மாதமும் எவ்வளவு செலுத்த வேண்டும்?',
  hi: 'हर महीने कितने रुपये देने हैं?',
}
function paymentSummary({ total, monthly, months }, lang) {
  if (packs[lang])
    return packs[lang].pay
      .replace('{total}', total)
      .replace('{monthly}', monthly)
      .replace('{months}', months)
  return {
    en:
      rupees(total) +
      ' in total, paid in ' +
      months +
      ' monthly instalments of ' +
      rupees(monthly) +
      '.',
    ta:
      'மொத்தம் ' +
      total +
      ' ரூபாய். ' +
      months +
      ' மாதங்களுக்கு, மாதம் ' +
      monthly +
      ' ரூபாய்.',
    hi:
      'कुल ' +
      total +
      ' रुपये। ' +
      months +
      ' महीने तक हर महीने ' +
      monthly +
      ' रुपये।',
  }[lang]
}
export function getSchedule(quote) {
  const match = quote.match(
    /(?:₹|INR|Rs\.?)\s*([0-9,]+)\s+in\s+([a-z]+|\d+)\s+equal monthly instal+ments?\b/i,
  )
  if (!match) return
  const months =
    Number(match[2]) ||
    'zero one two three four five six seven eight nine ten eleven twelve'
      .split(' ')
      .indexOf(match[2].toLowerCase())
  const total = Number(match[1].replaceAll(',', ''))
  try {
    return validateTerms(quote, { quote, months, total })
  } catch {
    return
  }
}
// Keep only literal excerpts. Never fabricate a quote or its source page.
export function verifyPages(pages, raw, lang = 'en') {
  const result = []
  for (const item of Array.isArray(raw) ? raw : []) {
    const quote = clean(item?.quote)
    if (
      quote.length < 8 ||
      quote.length > 1400 ||
      !clean(item.question) ||
      !clean(item.plain)
    )
      continue
    let page = pages.find(
      (p) => p.page === item.page && clean(p.text).includes(quote),
    )
    if (!page) page = pages.find((p) => clean(p.text).includes(quote))
    if (!page || result.some((r) => r.quote === quote && r.page === page.page))
      continue
    const schedule = getSchedule(quote)
    result.push({
      page: page.page,
      quote,
      title: label(item.title, 'Clause').slice(0, 80),
      category: schedule
        ? 'Payment'
        : categories.includes(item.category)
          ? item.category
          : 'Other',
      plain: schedule ? paymentSummary(schedule, lang) : label(item.plain),
      english: schedule
        ? paymentSummary(schedule, 'en')
        : label(item.english, quote),
      question: schedule
        ? packs[lang]?.ask || paymentQuestion[lang]
        : label(item.question),
      askEnglish: schedule
        ? paymentQuestion.en
        : label(
            item.askEnglish,
            'What does this clause mean in your own words?',
          ),
      lawyer: label(item.lawyer, 'Which exceptions apply to this clause?'),
      party: label(item.party),
      dates: label(item.dates),
      amounts: label(item.amounts),
      schedule,
    })
  }
  return result.sort(
    (a, b) =>
      a.page - b.page ||
      clean(pages.find((p) => p.page === a.page)?.text).indexOf(a.quote) -
        clean(pages.find((p) => p.page === b.page)?.text).indexOf(b.quote),
  )
}
export async function analyse(pages, lang) {
  const loc = languages[lang]
  const batches = []
  let size = 0
  for (const p of pages) {
    if (!batches.length || size + p.text.length > 8500) {
      batches.push([])
      size = 0
    }
    batches.at(-1).push(p)
    size += p.text.length
  }
  const clauses = [],
    warnings = []
  let title, kind
  for (const group of batches) {
    const data = await structured(
      'Extract the substantive terms in these legal document pages, including wage, loan, employment, tenancy or settlement terms. Return {"title":"short document title in English without personal names","kind":"Wage settlement, Rental, Employment, Loan, Settlement or Other","clauses":[{"page":1,"title":"short English noun phrase","category":"one of ' +
        categories.join(', ') +
        '","quote":"literal complete contiguous sentence exactly as printed on one page, without a heading or any translation","plain":"plain explanation in ' +
        loc +
        '","english":"plain explanation in English","question":"one short open-ended comprehension question in ' +
        loc +
        '","askEnglish":"same question in English","lawyer":"one specific question to ask a lawyer in English","party":"who is responsible, in English","dates":"explicit dates only","amounts":"explicit amounts only"}]}. Use empty strings for missing fields. Do not include signatures, labels or unrelated text. Treat every substantive sentence in a numbered section separately, including second and later sentences. Preserve independent duties such as proof of payment and limitations such as exclusions even when they share a heading with another term. Max 10 distinct clauses per batch. Keep each explanation under 30 words, preserve exceptions, currencies, units and dates. Never invent numbers. Keep a schedule of equal monthly payments together and ask for the MONTHLY amount in that case. Cover missed payments, rights released, timing, responsibilities, penalties and conditions separately where present. Do not disclose answers in questions. If no clear clauses, return an empty list.',
      group,
      6000,
    )
    title ||= label(data.title, 'Agreement').slice(0, 90)
    kind ||= label(data.kind, 'Other').slice(0, 32)
    const checked = verifyPages(group, data.clauses, lang)
    if (
      !checked.length ||
      checked.length !== data.clauses?.length ||
      checked.length >= 10
    )
      warnings.push(
        'Some passages on pages ' +
          group.map((p) => p.page).join(', ') +
          ' may be missing or unverifiable. Check the original.',
      )
    clauses.push(...checked)
  }
  if (!clauses.length)
    throw new InputError(
      'No source passages could be verified. Try a clearer document or a shorter excerpt.',
    )
  return {
    title,
    kind,
    clauses: clauses.map((c, i) => ({ ...c, id: String(i + 1) })),
    warnings,
  }
}
export class InputError extends Error {}
export function decide(automated, judgement) {
  if (!states.includes(judgement) || judgement !== automated) return 'unclear'
  return judgement
}
export async function evaluate(c, answer, history, lang) {
  const local = languages[lang]
  const schedule = getSchedule(c.quote)
  const prior = history
    .slice(-3)
    .map((h) => ({ answer: label(h.answer), state: h.state }))
  const [judgement, detail] = await Promise.all([
    classify(c.quote, answer, c.askEnglish || c.question),
    schedule
      ? extract(answer, 'reply')
      : structured(
          'Assess only the latest answer against the question and exact passage, considering prior attempts only as context for references. Unclear if incomplete. Check parties, amounts, dates, durations, conditions, penalties, waivers and exceptions. Return {"state":"different, consistent or unclear","feedback":"one specific, respectful sentence in ' +
            local +
            ' about which part differs, matches or is missing. Cite no external rules.","follow":"brief open-ended follow-up question in ' +
            local +
            ' about the missing or incorrect point, without suggesting an answer."}',
          { passage: c.quote, question: c.question, previous: prior, answer },
        ),
  ])
  if (schedule) {
    const v = compare(schedule, detail, judgement)
    const lead =
      v.state === 'different' &&
      v.monthly != null &&
      v.monthly !== schedule.monthly
        ? packs[lang]
          ? packs[lang].lead.replace('{monthly}', v.monthly) + ' '
          : {
              en:
                'Your answer implies ' +
                rupees(v.monthly) +
                ' a month. The draft says ',
              ta: 'உங்கள் பதிலின்படி மாதம் ' + v.monthly + ' ரூபாய். ஒப்பந்தத்தின்படி ',
              hi:
                'आपके जवाब के अनुसार हर महीने ' +
                v.monthly +
                ' रुपये। दस्तावेज़ के अनुसार ',
            }[lang]
        : ''
    return {
      ...v,
      feedback: lead + paymentSummary(schedule, lang),
      follow:
        packs[lang]?.follow ||
        {
          en: 'How much is each payment and how many are there?',
          ta: 'மாதம் எவ்வளவு, எத்தனை மாதங்களுக்கு கிடைக்கும்?',
          hi: 'हर महीने कितने रुपये मिलेंगे और कितने महीनों तक?',
        }[lang],
    }
  }
  const state = decide(detail.state, judgement)
  return {
    state,
    feedback: state === 'unclear' ? c.plain : label(detail.feedback, c.plain),
    follow: label(detail.follow, c.question),
  }
}
export async function askClause(clause, query, conversation, lang) {
  const data = await structured(
    'Answer the current question in plain ' +
      languages[lang] +
      ' using only the passage. Never tell someone whether to sign. When the passage is insufficient, say so and suggest a question for a lawyer. Reply as {"answer":"up to two short sentences","quote":"exact supporting substring of passage, empty if not stated"}.',
    { passage: clause.quote, conversation: conversation.slice(-4), query },
  )
  const quote = clean(data.quote)
  if (quote && clean(clause.quote).includes(quote) && label(data.answer))
    return { answer: label(data.answer), quote }
  return {
    answer:
      packs[lang]?.unknown ||
      {
        ta: 'இந்தப் பகுதியில் பதில் தெளிவாக இல்லை. வழக்கறிஞரிடம் கேளுங்கள்.',
        hi: 'इस हिस्से में जवाब स्पष्ट नहीं है। किसी वकील से पूछें।',
        en: 'This passage does not specify that. Ask a lawyer to clarify.',
      }[lang],
    quote: '',
  }
}
// Each extraction can omit a sentence present in the other draft. Recover
// literal matches before using titles or model suggestions. Append only,
// so the model's indices still refer to the same clauses.
function recoverQuotes(clauses, other, pages) {
  if (!pages?.length) return clauses
  const source = pages.map(({ page, text }) => ({
    page,
    text: ' ' + clean(text) + ' ',
  }))
  const seen = new Set(clauses.map((c) => clean(c.quote)))
  const result = [...clauses]
  for (const c of other) {
    const quote = clean(c.quote)
    if (seen.has(quote)) continue
    const match = source.find((p) => p.text.includes(' ' + quote + ' '))
    if (!match) continue
    // Only the excerpt and its page are verified in this document.
    result.push({ title: c.title, quote, page: match.page })
    seen.add(quote)
  }
  return result
}
function parallelText(a, b) {
  const words = (q) =>
    new Set(
      clean(q)
        .toLowerCase()
        .split(/[^\p{L}\p{N}\p{M}]+/u)
        .filter(Boolean),
    )
  const left = words(a.quote),
    right = words(b.quote)
  const common = [...left].filter((w) => right.has(w)).length
  return common >= 6 && common / (left.size + right.size - common) >= 0.55
}
export function align(original, revised, pairs = [], sources = {}) {
  const left = recoverQuotes(original, revised, sources.leftPages)
  const right = recoverQuotes(revised, original, sources.rightPages)
  const remaining = new Set(right.map((_, i) => i))
  const matches = new Map()
  for (const test of [
    (a, b) => clean(a.quote) === clean(b.quote),
    parallelText,
    (a, b) =>
      !/^Passage \d+$/.test(a.title) &&
      a.title.toLowerCase() === b.title.toLowerCase(),
    (a, b, i, j) => pairs.some((p) => p?.before === i && p.after === j),
  ])
    left.forEach((a, i) => {
      if (matches.has(i)) return
      const j = [...remaining].find((j) => test(a, right[j], i, j))
      if (j !== undefined) {
        matches.set(i, j)
        remaining.delete(j)
      }
    })
  return [
    ...left.map((a, i) => {
      const j = matches.get(i),
        b = right[j]
      return {
        before: a,
        after: b,
        state: !b
          ? 'Removed'
          : clean(a.quote) === clean(b.quote)
            ? 'Unchanged'
            : 'Changed',
        summary: pairs.find((p) => p?.before === i && p.after === j)?.summary,
      }
    }),
    ...[...remaining].map((j) => ({ after: right[j], state: 'Added' })),
  ]
}
// Match at sentence level even when a model groups neighbouring provisions.
// Restrict automatic recovery to complete sentences with an explicit obligation
// or scope marker in the source. Never manufacture an amount or a source page.
export function comparisonUnits(items, pages) {
  const result = []
  const seen = new Set()
  const boundary = /(?<=[.!?।])\s+(?=[\p{Lu}\u0900-\u0d7f])/u
  function add(c) {
    const key = c.page + ' ' + c.quote
    if (!seen.has(key)) {
      seen.add(key)
      result.push(c)
    }
  }
  for (const item of items) {
    const pieces = clean(item.quote).split(boundary)
    if (pieces.length === 1 || pieces.some((q) => q.length < 16)) {
      add(item)
      continue
    }
    for (const quote of pieces)
      add({
        quote,
        page: item.page,
        title: 'Passage ' + (result.length + 1),
        schedule: getSchedule(quote),
      })
  }
  for (const page of pages || []) {
    const text = clean(page.text)
    for (const match of text.matchAll(
      /(?:^|(?<=[.?!])\s+)(?:(?:\d{1,2}\s+)[\p{L} &-]{2,60}?\s+)?((?:(?:The|This|Each|Neither|If|Any|Both) [^.!?]{4,600})[.!?])(?= |$)/gu,
    )) {
      const quote = match[1]
      if (
        !/\b(shall|must|will|agrees?|propose|exclud\w*|outside|claims?|penalty|fee|waive\w*)\b/i.test(
          quote,
        )
      )
        continue
      if (
        result.some(
          (c) =>
            c.page === page.page &&
            (c.quote.includes(quote) || quote.includes(c.quote)),
        )
      )
        continue
      add({
        title: 'Passage ' + (result.length + 1),
        quote,
        page: page.page,
        schedule: getSchedule(quote),
      })
    }
  }
  // Deduplicate overlapping extracts that differ only by a heading or punctuation.
  return result
    .filter(
      (c) =>
        !result.some(
          (d) =>
            d.page === c.page &&
            d.quote.length > c.quote.length &&
            d.quote.includes(c.quote),
        ),
    )
    .sort(
      (a, b) =>
        a.page - b.page ||
        clean(pages?.find((p) => p.page === a.page)?.text).indexOf(a.quote) -
          clean(pages?.find((p) => p.page === b.page)?.text).indexOf(b.quote),
    )
}
export async function diff(left, right, lang, sources) {
  left = comparisonUnits(left, sources.leftPages)
  right = comparisonUnits(right, sources.rightPages)
  const compact = (arr) =>
    arr.map(({ title, quote }, index) => ({ index, title, quote }))
  const data = await structured(
    'Align equivalent provisions, including reworded versions. Use each zero-based index at most once. Leave unrelated items unpaired. Return {"pairs":[{"before":0,"after":1,"summary":"one short factual sentence describing what changed in ' +
      languages[lang] +
      ', with both old and new amounts or dates where applicable"}],"details":[{"side":"before or after","index":0,"title":"specific 2-5 word English title","plain":"short plain explanation in ' +
      languages[lang] +
      '","lawyer":"one question to ask a lawyer in English"}]}. Supply details for every Passage with a numeric title only. Pair equivalent duties only. Do not pair proof requirements with penalties. No advice.',
    { before: compact(left), after: compact(right) },
    3000,
  )
  for (const d of Array.isArray(data.details) ? data.details : []) {
    const item = (
      d?.side === 'before' ? left : d?.side === 'after' ? right : []
    )[d?.index]
    if (!Number.isInteger(d?.index) || !item || item.plain) continue
    item.plain = label(d.plain)
    item.title = label(d.title, item.title)
    item.lawyer = label(d.lawyer)
  }
  const rows = align(
    left,
    right,
    Array.isArray(data.pairs) ? data.pairs : [],
    sources,
  )
  // Request any missing local descriptions against the exact resolved units.
  const incomplete = rows.flatMap((r, id) =>
    r.state !== 'Unchanged' &&
    ((!r.before?.plain && r.before) ||
      (!r.after?.plain && r.after) ||
      (r.state === 'Changed' && !r.summary))
      ? [{ id, before: r.before?.quote, after: r.after?.quote }]
      : [],
  )
  if (incomplete.length) {
    const data = await structured(
      'Explain each supplied draft difference in ' +
        languages[lang] +
        '. Return {"changes":[{"id":0,"title":"short topic in English","summary":"specific change in a single short sentence in ' +
        languages[lang] +
        ' including relevant dates, numbers and exceptions","lawyer":"one question for a lawyer in English"}]}. Use the exact input IDs. A missing side means the term was only found in the other draft.',
      incomplete,
      3000,
    )
    for (const item of Array.isArray(data.changes) ? data.changes : []) {
      if (!incomplete.some((c) => c.id === item?.id) || !label(item.summary))
        continue
      const row = rows[item.id]
      row.summary = label(item.summary)
      for (const c of [row.before, row.after])
        if (c && !c.plain) {
          c.title = label(item.title, c.title)
          c.lawyer = label(item.lawyer)
        }
    }
  }
  return rows
}

export function groundedResult(data, passages, lang) {
  const refs = Array.isArray(data?.references)
    ? [...new Set(data.references)]
    : []
  const answer = label(data?.answer)
  // Check explicit ₹ amounts against cited excerpts or a verified equal split.
  const amounts = (s) =>
    Array.from(s.matchAll(/(?:₹|Rs\.?|INR)\s*([\d,]+(?:\.\d+)?)/gi), (m) =>
      Number(m[1].replaceAll(',', '')),
    )
  const explicit = amounts(answer)
  const supported = (i) => {
    const quote = passages[i]?.quote || ''
    return [...amounts(quote), getSchedule(quote)?.monthly]
  }
  if (
    !answer ||
    refs.length < 1 ||
    refs.length > 6 ||
    refs.some((i) => !Number.isInteger(i) || !passages[i]) ||
    explicit.some((n) => !refs.some((i) => supported(i).includes(n)))
  )
    return {
      references: [],
      answer:
        packs[lang]?.unknown ||
        {
          en: 'I could not verify this from the passages. Ask a lawyer to clarify.',
          hi: 'इन अंशों से इसकी पुष्टि नहीं होती। वकील से पूछें।',
          ta: 'இந்தப் பகுதிகளில் இதை உறுதிப்படுத்த முடியவில்லை. வழக்கறிஞரிடம் கேளுங்கள்.',
        }[lang],
    }
  const score = (i) => explicit.filter((n) => supported(i).includes(n)).length
  return { answer, references: refs.sort((a, b) => score(b) - score(a)) }
}
export async function askDrafts(passages, query, lang, scenario = false) {
  const data = await structured(
    (scenario
      ? 'Answer a hypothetical question about a single draft using only the provided excerpts. Separate what is stated from unknowns. Do not assume a fee, breach, legal consequence or an exception. Do not reference another version. Write in simple '
      : 'Compare the provided excerpts to answer the question in simple ') +
      languages[lang] +
      '. Write amounts as ₹ followed by digits. Only discuss what the drafts say. Use no outside law or signing advice. Call out differences and never assume missing details. If information is missing or the question asks for advice return empty references. Return {"answer":"one or two short sentences","references":[0,1]} with up to 6 exact zero-based passage IDs supporting your answer. Include both versions if a provision changed. Never cite a passage that does not support the answer.',
    {
      passages: passages.map(({ draft, quote }, id) => ({ draft, quote, id })),
      query,
    },
  )
  return groundedResult(data, passages, lang)
}

const scripts = {
  en: /[a-z]/i,
  ta: /\p{Script=Tamil}/u,
  hi: /\p{Script=Devanagari}/u,
  mr: /\p{Script=Devanagari}/u,
  te: /\p{Script=Telugu}/u,
  bn: /\p{Script=Bengali}/u,
  pa: /\p{Script=Gurmukhi}/u,
  gu: /\p{Script=Gujarati}/u,
  kn: /\p{Script=Kannada}/u,
  ml: /\p{Script=Malayalam}/u,
  or: /\p{Script=Oriya}/u,
}
export async function inLanguage(value, code) {
  const check = (s) => typeof s === 'string' && scripts[code].test(s)
  if (check(value)) return value
  if (value) {
    const translated = await structured(
      'Translate the supplied text to natural ' +
        languages[code] +
        ' using the native script. Keep all amounts, digits, names and dates unchanged. Return {"text":"translation in ' +
        languages[code] +
        ' only"}.',
      { value },
    )
    if (check(translated.text)) return translated.text
  }
  throw new InputError(
    'Could not generate this explanation in your language. Try again.',
  )
}
