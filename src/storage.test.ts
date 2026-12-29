import { expect, test } from 'vitest'
import { sample, sampleDiff } from './library'
import { stats, strip } from './model'
test('each agreement has a complete set of multilingual questions and explanations', () => {
  for (let i = 0; i <= 5; i++) {
    for (const lang of ['en', 'hi', 'ta'] as const) {
      const r = sample(i, lang)
      const script = {
        en: /[a-z]/,
        hi: /[\u0900-\u097f]/,
        ta: /[\u0b80-\u0bff]/,
      }[lang]
      expect(r.clauses.length).toBeGreaterThan(1)
      expect(stats(r).unseen).toBe(r.clauses.length)
      for (const c of r.clauses) {
        expect(c.question).toMatch(script)
        expect(c.plain).toMatch(script)
        expect(c.lawyer).toBeTruthy()
      }
    }
  }
})
test('version comparison retains source excerpts', () => {
  const pairs = sampleDiff(sample(0, 'ta'), sample(5, 'ta'))
  expect(pairs.filter((p) => p.state === 'Changed')).toHaveLength(3)
  expect(pairs[0].after?.schedule?.monthly).toBe(5000)
})
test('clarified answers remain distinct from a first match', () => {
  const r = sample(2, 'hi')
  const a = { answer: 'Example', feedback: 'Example' }
  r.clauses[0].attempts = [
    { ...a, state: 'different' },
    { ...a, state: 'consistent' },
  ]
  expect(stats(r)).toEqual({ matched: 0, clarified: 1, open: 0, unseen: 2 })
  expect(
    strip({ ...r, file: new File(['text'], 'personal.pdf') }).file,
  ).toBeUndefined()
})

import { forExport, questionsFor } from './model'
test('private export strips personal inputs and discussion list keeps only open items', () => {
  const r = sample(0, 'te')
  const c = r.clauses[0]
  c.note = 'Sensitive note'
  c.flagged = true
  c.attempts = [
    { answer: 'Sensitive answer', feedback: 'ok', state: 'consistent' },
  ]
  c.chat = [{ query: 'Sensitive question', answer: 'ok', quote: c.quote }]
  expect(JSON.stringify(forExport(r, false))).not.toContain('Sensitive')
  expect(questionsFor(r, false)).not.toContain('Sensitive')
  expect(questionsFor(r, true)).toContain('Sensitive note')
  expect(questionsFor(r, true)).not.toContain(r.clauses[1].lawyer)
  expect(forExport(r, true).clauses[0].attempts?.length).toBe(1)
})
