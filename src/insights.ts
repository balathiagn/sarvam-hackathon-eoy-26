import { pack, local, money, type Pair, type Lang, type Clause } from './model'
import examples from './changes.json'

export function exampleChanges(lang: Lang): Pair[] {
  return examples.map((row, i) => {
    const make = (quote?: string, revised = false) =>
      quote
        ? {
            quote,
            title: row.title,
            page: 1,
            lawyer: row.lawyer,
            schedule:
              i === 0
                ? revised
                  ? { monthly: 10000, total: 80000, months: 8 }
                  : { monthly: 12000, total: 72000, months: 6 }
                : undefined,
          }
        : undefined
    const t = pack(lang)
    const summary = t
      ? [t.change0, t.change1, t.change2, t.change3][i]
      : row[lang as 'ta' | 'en' | 'hi']
    return {
      before: make(row.same || row.before),
      after: make(row.same || row.after, true),
      state: row.same
        ? 'Unchanged'
        : !row.after
          ? 'Removed'
          : !row.before
            ? 'Added'
            : 'Changed',
      summary,
      clip: summary ? '/brief/' + lang + i + '.mp3' : undefined,
    }
  })
}
export function explanation(v: Pair, lang: Lang) {
  if (v.state === 'Unchanged') return ''
  if (v.clip) return v.summary!
  if (v.state !== 'Changed' && v.summary) return v.summary
  const a = v.before?.schedule,
    b = v.after?.schedule
  const t = pack(lang)
  if (t) {
    const describe = (p: NonNullable<typeof a>) =>
      t.pay
        .replace('{monthly}', String(p.monthly))
        .replace('{months}', String(p.months))
        .replace('{total}', String(p.total))
    if (a && b)
      return [t.original, describe(a), t.revised, describe(b)].join(' ')
    if (v.state === 'Added')
      return t.added + ' ' + (v.after?.plain || v.after?.quote)
    if (v.state === 'Removed')
      return t.removed + ' ' + (v.before?.plain || v.before?.quote)
  }
  if (a && b) {
    const describe = (p: typeof a) =>
      local(
        lang,
        money(p.total) +
          ' in ' +
          p.months +
          ' instalments of ' +
          money(p.monthly),
        p.total +
          ' ரூபாய். ' +
          p.months +
          ' மாதங்களுக்கு மாதம் ' +
          p.monthly +
          ' ரூபாய்',
        p.total +
          ' रुपये। ' +
          p.months +
          ' महीने तक हर महीने ' +
          p.monthly +
          ' रुपये',
      )
    return (
      local(lang, 'Original draft. ', 'முதல் வரைவு. ', 'पहला मसौदा। ') +
      describe(a) +
      local(lang, '. Revised draft. ', '. புதிய வரைவு. ', '। नया मसौदा। ') +
      describe(b) +
      '.'
    )
  }
  if (v.state === 'Removed')
    return (
      local(
        lang,
        'Only found in the original draft. ',
        'முதல் வரைவில் மட்டும் உள்ள நிபந்தனை. ',
        'केवल पहले मसौदे में मिली शर्त। ',
      ) + (v.before?.plain || v.before?.quote)
    )
  if (v.state === 'Added')
    return (
      local(
        lang,
        'New in the revised draft. ',
        'புதிய வரைவில் சேர்க்கப்பட்ட நிபந்தனை. ',
        'नए मसौदे में जोड़ी गई शर्त। ',
      ) + (v.after?.plain || v.after?.quote)
    )
  return (
    v.summary ||
    [v.before?.plain || v.before?.quote, v.after?.plain || v.after?.quote]
      .filter(Boolean)
      .join(' → ')
  )
}
// Preserve the exact words on both sides. Mark only tokens outside the longest common subsequence.
export function wordChanges(left: string, right: string) {
  const split = (s: string) => s.split(/\s+/)
  const a = split(left),
    b = split(right)
  const sizes = Array.from(
    { length: a.length + 1 },
    () => new Uint16Array(b.length + 1),
  )
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      sizes[i][j] =
        a[i] === b[j]
          ? 1 + sizes[i + 1][j + 1]
          : Math.max(sizes[i + 1][j], sizes[i][j + 1])
  const sameA = new Set<number>(),
    sameB = new Set<number>()
  let i = 0,
    j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      sameA.add(i++)
      sameB.add(j++)
    } else if (sizes[i + 1][j] > sizes[i][j + 1]) i++
    else j++
  }
  return [
    a.map((word, k) => ({ word, changed: !sameA.has(k) })),
    b.map((word, k) => ({ word, changed: !sameB.has(k) })),
  ]
}

type Schedule = NonNullable<Clause['schedule']>
export const paidThrough = (s: Schedule, m: number) =>
  Math.min(s.months, m) * s.monthly
export function paymentDates(text: string, s: Schedule) {
  // Only produce dated events for an explicit, self-consistent monthly range.
  const spec = text.match(
    /\bstarting on (\d{1,2}) ([a-z]+) (\d{4}) and ending on (\d{1,2}) ([a-z]+) (\d{4})\b/i,
  )
  if (
    !spec ||
    spec[1] !== spec[4] ||
    s.total !== s.months * s.monthly ||
    s.months > 120
  )
    return []
  const names =
    'january february march april may june july august september october november december'.split(
      ' ',
    )
  const from = names.indexOf(spec[2].toLowerCase()),
    to = names.indexOf(spec[5].toLowerCase())
  if (
    from < 0 ||
    to < 0 ||
    (+spec[6] - Number(spec[3])) * 12 + to - from + 1 !== s.months
  )
    return []
  const days = Array.from(
    { length: s.months },
    (_, i) => new Date(Date.UTC(+spec[3], from + i, +spec[1])),
  )
  if (days.some((d) => d.getUTCDate() !== +spec[1])) return []
  return days.map((d) => d.toISOString().slice(0, 10))
}
export function calendar(dates: string[]) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Samjhauta//Draft review//EN',
    ...dates.flatMap((date, i) => [
      'BEGIN:VEVENT',
      'UID:' + crypto.randomUUID() + '@samjhauta.local',
      'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + date.replaceAll('-', ''),
      'SUMMARY:Check proposed instalment ' + (i + 1) + ' of ' + dates.length,
      'STATUS:TENTATIVE',
      'TRANSP:TRANSPARENT',
      'CLASS:PRIVATE',
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
export function downloadFile(blob: Blob, name: string) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(blob)
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

// Accept whole rupees and standard Indian or international comma grouping.
// The decimal digits in each supported script occupy ten contiguous code points.
export function rupeeInput(text: string) {
  const base = [0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66]
  const digits = [...text.trim().replace(/^₹\s*/, '')]
    .map((c) => {
      const n = c.codePointAt(0)!
      const start = base.find((z) => n >= z && n < z + 10)
      return start === undefined ? c : String(n - start)
    })
    .join('')
  if (!/^(?:\d+|\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)$/.test(digits))
    return
  const n = Number(digits.replaceAll(',', ''))
  if (Number.isInteger(n) && n > 0 && n <= 1e9) return n
}
