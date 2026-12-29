/// <reference types="node" />
import { test, expect } from 'vitest'
import { sample } from './library'
import { languages, type Lang } from './model'
import {
  exampleChanges,
  explanation,
  wordChanges,
  calendar,
  paidThrough,
  paymentDates,
} from './insights'
import { statSync } from 'node:fs'
const scripts = {
  en: /[a-z]/,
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
for (const lang of Object.keys(languages) as Lang[])
  test(lang + ' lessons, comparisons and recorded explanations', () => {
    for (let i = 0; i <= 5; i++)
      for (const c of sample(i, lang).clauses) {
        expect(c.question).toMatch(scripts[lang])
        expect(c.plain).toMatch(scripts[lang])
      }
    const rows = exampleChanges(lang)
    expect(
      rows.filter((v) => v.state !== 'Unchanged').map((v) => v.state),
    ).toEqual(['Changed', 'Changed', 'Removed', 'Added'])
    expect(rows.find((v) => v.before?.title === 'Exclusions')?.state).toBe(
      'Unchanged',
    )
    for (const r of rows.slice(0, 4)) {
      expect(explanation(r, lang)).toMatch(scripts[lang])
      expect(
        explanation(
          {
            ...r,
            clip: undefined,
            before: r.before && { ...r.before, plain: r.summary },
            after: r.after && { ...r.after, plain: r.summary },
          },
          lang,
        ),
      ).toMatch(scripts[lang])
      expect(statSync('public' + r.clip).size).toBeGreaterThan(15000)
    }
  })
test('timeline caps payments at the last month and exports only verified calendar dates', () => {
  const rows = exampleChanges('ta')
  const a = rows[0].before!.schedule!,
    b = rows[0].after!.schedule!
  expect(paidThrough(b, 6) - paidThrough(a, 6)).toBe(-12000)
  expect(paidThrough(b, 8) - paidThrough(a, 8)).toBe(8000)
  const dates = paymentDates(rows[1].after!.quote, b)
  expect(dates).toHaveLength(8)
  expect(calendar(dates)).toContain('DTSTART;VALUE=DATE:20270810\r\n')
  expect(paymentDates(rows[1].before!.quote, b)).toEqual([])
  expect(
    paymentDates('starting on 31 January 2027 and ending on 31 August 2027', b),
  ).toEqual([])
})
test('diff keeps amounts and does not mark repeated words as edits', () => {
  expect(
    wordChanges('pay ₹20 a month', 'pay ₹30 a month').map((xs) =>
      xs.filter((x) => x.changed).map((x) => x.word),
    ),
  ).toEqual([['₹20'], ['₹30']])
})

import { rupeeInput } from './insights'
test('accepts local digits without guessing at decimals or bad comma placement', () => {
  for (const v of [
    '₹१२,०००',
    '௧௨௦௦௦',
    '೧೨೦೦೦',
    '౧౨౦౦౦',
    '૧૨,૦૦૦',
    '੧੨੦੦੦',
    '১২,০০০',
    '୧୨୦୦୦',
    '൧൨൦൦൦',
    '12,000',
  ])
    expect(rupeeInput(v)).toBe(12000)
  for (const v of ['0', '-1', '2,3', '100.50', '12 lakh', ''])
    expect(rupeeInput(v)).toBeUndefined()
  expect(rupeeInput('₹3,60,000')).toBe(360000)
})
