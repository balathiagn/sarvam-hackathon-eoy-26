type Terms = { total: number; monthly: number; months: number }
export function lateRule(text: string) {
  const m = text.match(
    /\bmore than (\d+|[a-z]+) (?:calendar )?days late\b[^.]*?(?:one-time late fee of |incurs a )₹([\d,]+)(?: fee)?/i,
  )
  if (
    !m ||
    /unless|except|subject to|per day|daily|interest|not |waived/i.test(text)
  )
    return
  const days =
    Number(m[1]) ||
    'zero one two three four five six seven eight nine ten eleven twelve'
      .split(' ')
      .indexOf(m[1].toLowerCase())
  const amount = Number(m[2].replaceAll(',', ''))
  if (days > 0 && days <= 365 && amount > 0 && Number.isSafeInteger(amount))
    return { days, amount }
}
export function simulate(
  s: Terms | undefined,
  count: number,
  part: number,
  days: number,
  rule?: ReturnType<typeof lateRule> | null,
) {
  const received = s ? Math.min(s.total, count * s.monthly + part) : 0
  return {
    received,
    balance: s ? s.total - received : 0,
    fee: rule ? (days > rule.days ? rule.amount : 0) : undefined,
  }
}

export type Finding = { title: string; question: string; index?: number }
export function inspect(
  items: { quote: string; english?: string }[],
): Finding[] {
  const checks: [RegExp, string, string][] = [
    [
      /\b(?:all claims|full and final|waiv\w*|release[sd]?|all employment claims)\b/i,
      'Scope of release',
      'Which claims would end, and at what point?',
    ],
    [
      /\b(?:reasonable|promptly|at (?:its|their|his|her) discretion|as soon as possible|as appropriate|when possible|without notice)\b/i,
      'Unclear wording',
      'Who decides what this means and by what date?',
    ],
    [
      /\b(?:penalt\w*|late fee|incurs a|forfeit\w*|non.refundable|deductions?|interest)\b/i,
      'Fees or deductions',
      'How much can be charged, how often and under what conditions?',
    ],
    [
      /\b(?:irrevocable|sole discretion|without cause|automatically renew\w*|unilateral\w*)\b/i,
      'Control over changes',
      'Can both sides change or end this term?',
    ],
    [
      /_{3,}|\[insert\b|\b(?:TBD|TBA)\b/i,
      'Unfilled detail',
      'What information belongs in this blank?',
    ],
  ]
  const topics: [RegExp, string, string][] = [
    [
      /\b(?:dispute resolution|mediat\w+|arbitrat\w+|grievance|complaint|jurisdiction|resolve disputes)\b/i,
      'Dispute process',
      'Where can a disagreement about this draft be raised?',
    ],
    [
      /\b(?:amend\w*|modif\w*|change in writing|changes? to this)\b/i,
      'Changes to the agreement',
      'How can both sides make and record a change?',
    ],
  ]
  const texts = items.map((c) => c.quote + ' ' + (c.english || ''))
  if (/₹|payment|wages?|instalment|refund|salary/i.test(texts.join(' ')))
    topics.push(
      [
        /\b(receipts?|acknowledg\w*|proof of payment|payment confirmation)\b/i,
        'Proof of payment',
        'How will payments be documented?',
      ],
      [
        /\b(?:late|delay\w*|default|missed|overdue|fails? to pay)\b/i,
        'Missed payment',
        'What happens if a payment is missed?',
      ],
      [
        /\b(?:due|by the|within \w+ days|starting on|payable on|before \d+)\b/i,
        'Payment deadline',
        'What is the exact due date?',
      ],
    )
  const findings: Finding[] = []
  texts.forEach((text, index) => {
    for (const [pattern, title, question] of checks)
      if (pattern.test(text)) findings.push({ index, title, question })
  })
  for (const [re, title, question] of topics)
    if (!texts.some((t) => re.test(t))) findings.push({ title, question })
  return findings
}

import type { Clause } from './model'
export function understanding(c: Clause) {
  const latest = c.attempts?.at(-1),
    exercise = c.practice?.at(-1)
  if ([exercise, latest].some((a) => a?.state === 'different'))
    return 'Different from draft'
  if ([exercise, latest].some((a) => a?.state === 'unclear'))
    return 'Needs clarification'
  if (!latest) return exercise ? 'Practised only' : 'Not reviewed'
  return c.attempts?.some((a) => a.state !== 'consistent')
    ? 'Clarified'
    : 'Matched'
}
export function revisit(clauses: Clause[]) {
  const priorities = [
    'Different from draft',
    'Needs clarification',
    'Practised only',
    'Not reviewed',
  ]
  return priorities.flatMap((key) =>
    clauses.flatMap((c, i) => (understanding(c) === key ? [i] : [])),
  )
}
