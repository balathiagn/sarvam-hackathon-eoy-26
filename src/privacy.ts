// One replacement dictionary per review or pair. Originals never leave this closure.
const digits = /[\p{Nd}]/u
const patterns: [string, RegExp][] = [
  ['email', /[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi],
  ['PAN', /(?<![a-z0-9])[a-z]{5}\s*\d{4}\s*[a-z](?![a-z0-9])/gi],
  ['IFSC', /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi],
  [
    'bank',
    /(?:(?:bank\s*)?(?:account|a\/?c|acct)\s*(?:no\.?|number|#)?\s*[:=-]?\s*)(?:\p{Nd}[\s-]?){7,19}\p{Nd}(?!\p{Nd})/giu,
  ],
  ['ID', /(?<!\p{Nd})\p{Nd}{4}[\s-]?\p{Nd}{4}[\s-]?\p{Nd}{4}(?!\p{Nd})/gu],
  [
    'phone',
    /(?<!\p{Nd})(?:(?:\+?91|0)[\s-]?)?(?:\p{Nd}[\s-]?){9}\p{Nd}(?!\p{Nd})/gu,
  ],
  ['number', /(?<!\p{Nd})\p{Nd}{9,20}(?!\p{Nd})/gu],
]
export function masking() {
  const seen = new Map<string, string>()
  return (text: string) => {
    let count = 0
    for (const [name, pattern] of patterns)
      text = text.replace(pattern, (raw) => {
        count++
        const prefix = name === 'bank' ? raw.slice(0, raw.search(digits)) : ''
        const id = name + raw.slice(prefix.length).replace(/[\s-]/g, '')
        if (!seen.has(id))
          seen.set(id, '[' + name + ' ' + (seen.size + 1) + ']')
        return prefix + seen.get(id)
      })
    return { text, count }
  }
}
export type Mask = ReturnType<typeof masking>
