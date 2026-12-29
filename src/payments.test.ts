import { test, expect } from 'vitest'
import { dueDate, payments, paymentHistory, type Ledger } from './payments'
import { sample } from './library'
import { forExport } from './model'
test('month end uses the original day when available', () => {
  expect(dueDate('2028-01-31', 1)).toBe('2028-02-29')
  expect(dueDate('2028-01-31', 2)).toBe('2028-03-31')
})
test('multiple part payments reconcile without sending receipts into PDF requests', () => {
  const r = sample(0, 'ta')
  const plan: Ledger = {
    monthly: 10000,
    months: 3,
    first: '2028-01-31',
    entries: [
      {
        id: '1',
        period: 0,
        amount: 4000,
        date: '2028-01-31',
        receipt: new File(['test'], 'test.png'),
      },
    ],
  }
  r.ledger = plan
  expect(payments(plan, '2028-02-01').overdue).toBe(6000)
  plan.entries.push({ id: '2', period: 0, amount: 6000, date: '2028-02-01' })
  expect(payments(plan, '2028-02-29').overdue).toBe(0)
  expect(payments(plan, '2028-02-29').balance).toBe(20000)
  expect(paymentHistory(plan)).toContain('1,2028-01-31,4000,Yes')
  expect(paymentHistory(plan)).not.toContain('test.png')
  expect(forExport(r, true).ledger).toBeUndefined()
})
