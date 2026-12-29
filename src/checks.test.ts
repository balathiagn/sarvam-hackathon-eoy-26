import { expect, test } from 'vitest'
import { lateRule, simulate } from './checks'
import rows from './changes.json'
test('hypothetical fees preserve the strict calendar threshold, partial and missed amounts', () => {
  const rule = lateRule(rows[3].after!)
  const terms = { monthly: 10000, months: 8, total: 80000 }
  expect(simulate(terms, 5, 3000, 7, rule)).toEqual({
    received: 53000,
    balance: 27000,
    fee: 0,
  })
  expect(simulate(terms, 5, 0, 8, rule).fee).toBe(500)
  expect(simulate(terms, 8, 0, 20, rule).balance).toBe(0)
  expect(lateRule(rows[3].after + ' Unless excused.')).toBeUndefined()
  expect(simulate(terms, 0, 0, 8).fee).toBeUndefined()
})
import { inspect } from './checks'
test('concerns cite the exact passage, missing topics disappear when present', () => {
  const items = [{ quote: rows[0].before! }, { quote: rows[2].before! }]
  const flagged = inspect(items)
  expect(flagged.find((f) => f.title === 'Scope of release')?.index).toBe(0)
  expect(flagged.some((f) => f.title === 'Proof of payment')).toBe(false)
  expect(
    inspect(items.slice(0, 1)).some(
      (f) => f.title === 'Proof of payment' && f.index == null,
    ),
  ).toBe(true)
  expect(
    inspect([{ quote: 'The amount is TBD, due promptly.' }]).filter(
      (f) => f.index === 0,
    ),
  ).toHaveLength(2)
})

import { revisit, understanding } from './checks'
import { sample } from './library'
test('understanding map prioritises unresolved practice without claiming review', () => {
  const cs = sample(0, 'en').clauses
  const a = { answer: 'a', feedback: 'b', state: 'consistent' as const }
  cs[1].attempts = [{ ...a, state: 'unclear' }, a]
  cs[2].practice = [a]
  cs[3].attempts = [a]
  cs[3].practice = [{ ...a, state: 'different' }]
  expect(cs.map(understanding)).toEqual([
    'Not reviewed',
    'Clarified',
    'Practised only',
    'Different from draft',
  ])
  expect(revisit(cs)).toEqual([3, 2, 0])
})
