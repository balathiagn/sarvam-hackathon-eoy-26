export type Entry = {
  id: string
  period: number
  amount: number
  date: string
  receipt?: File
}
export type Ledger = {
  monthly: number
  months: number
  first: string
  entries: Entry[]
  source?: string
}
export function localDay(now = new Date()) {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10)
}
export function dueDate(first: string, index: number) {
  if (!first) return ''
  const [y, m, d] = first.split('-').map(Number)
  if (
    !Number.isInteger(y) ||
    y < 1900 ||
    y > 9900 ||
    !(m >= 1 && m <= 12) ||
    !(d >= 1 && d <= 31)
  )
    return ''
  const end = new Date(Date.UTC(y, m + index, 0))
  return new Date(Date.UTC(y, m - 1 + index, Math.min(d, end.getUTCDate())))
    .toISOString()
    .slice(0, 10)
}
export function payments(plan: Ledger, today = localDay()) {
  const rows = Array.from({ length: plan.months }, (_, period) => {
    const due = dueDate(plan.first, period)
    const paid = plan.entries
      .filter((e) => e.period === period)
      .reduce((sum, e) => sum + e.amount, 0)
    const remaining = plan.monthly - paid
    const overdue = !!due && due < today && remaining > 0
    return {
      period,
      due,
      paid,
      remaining,
      overdue,
      status: !remaining
        ? 'Paid'
        : overdue
          ? 'Overdue'
          : paid
            ? 'Part paid'
            : 'Pending',
    }
  })
  const total = plan.monthly * plan.months
  const received = rows.reduce((n, v) => n + v.paid, 0)
  const overdue = rows
    .filter((v) => v.overdue)
    .reduce((n, v) => n + v.remaining, 0)
  return { rows, received, total, balance: total - received, overdue }
}
export function paymentHistory(plan: Ledger) {
  const lines = [
    'Instalment,Due date,Expected INR,Received INR,Outstanding INR,Status',
    ...payments(plan).rows.map((row) =>
      [
        row.period + 1,
        row.due,
        plan.monthly,
        row.paid,
        row.remaining,
        row.status,
      ].join(','),
    ),
    '',
    'Instalment,Date received,Amount INR,Receipt attached',
    ...plan.entries.map((v) =>
      [v.period + 1, v.date, v.amount, v.receipt ? 'Yes' : 'No'].join(','),
    ),
  ]
  return lines.join('\r\n')
}
