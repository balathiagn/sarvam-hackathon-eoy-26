import { useState } from 'react'
import { Wallet, Download, Trash2, Paperclip, Plus } from 'lucide-react'
import { type Review, money } from './model'
import { type Ledger, localDay, payments, paymentHistory } from './payments'
import { downloadFile, rupeeInput, paymentDates } from './insights'
import { Button, Modal } from './ui'
import { tr } from './translate'

type Props = { r: Review; update: (r: Review) => void }
export function Tracker(props: Props) {
  const [show, open] = useState(false)
  return (
    <>
      <Button
        onClick={() => {
          window.dispatchEvent(new Event('stop-lesson'))
          open(true)
        }}
      >
        <Wallet />
        {tr('Payments')}
      </Button>
      {show && (
        <Modal title={tr('Payment tracker')} close={() => open(false)}>
          <Account {...props} />
        </Modal>
      )}
    </>
  )
}
function Account({ r, update }: Props) {
  const all = r.clauses.filter((c) => c.schedule)
  const [source, choose] = useState(all.length === 1 ? all[0].id : '')
  const item = all.find((c) => c.id === source)
  const s = item?.schedule
  const proposed = s ? r.clauses.flatMap((c) => paymentDates(c.quote, s)) : []
  const [first, date] = useState(r.ledger?.first || proposed[0] || ''),
    [amount, type] = useState(''),
    [duration, months] = useState(''),
    [period, select] = useState(-1),
    [record, input] = useState(''),
    [day, setDay] = useState(localDay()),
    [receipt, attach] = useState<File>(),
    [error, fail] = useState('')
  const [remove, confirm] = useState<string>()
  const plan = r.ledger
  function change(p?: Ledger) {
    update({ ...r, ledger: p })
    select(-1)
    fail('')
    input('')
    attach(undefined)
    confirm(undefined)
  }
  const monthly = s?.monthly || rupeeInput(amount)
  const term = s?.months || Number(duration)
  if (!plan)
    return (
      <>
        <p>
          {tr(
            'Choose a monthly schedule to track. Verify the first due date against the final agreement.',
          )}
        </p>
        {!!all.length && (
          <select
            aria-label={tr('Schedule')}
            className="pick"
            value={source}
            onChange={(e) => {
              choose(e.target.value)
              date('')
            }}
          >
            <option value="">{tr('Enter manually')}</option>
            {all.map((c) => (
              <option key={c.id} value={c.id}>
                {tr(c.title)} · {money(c.schedule?.total)}
              </option>
            ))}
          </select>
        )}
        {s ? (
          <div className="captions">
            <b>
              {s.months} × {money(s.monthly)} = {money(s.total)}
            </b>
            <p translate="no">{item?.quote}</p>
          </div>
        ) : (
          <div className="pair">
            <label>
              {tr('Monthly amount')}
              <input
                className="pick"
                inputMode="numeric"
                value={amount}
                onChange={(e) => type(e.target.value)}
              />
            </label>
            <label>
              {tr('Months')}
              <input
                className="pick"
                type="number"
                min={1}
                max={120}
                value={duration}
                onChange={(e) => months(e.target.value)}
              />
            </label>
          </div>
        )}
        <label>
          {tr('First due date')}
          <input
            className="pick"
            type="date"
            min="1900-01-01"
            max="9900-12-31"
            value={first}
            onChange={(e) => date(e.target.value)}
          />
        </label>
        <small>
          {tr(
            'For shorter months the last day is used. Only whole rupees and up to 120 equal instalments are supported.',
          )}
        </small>
        <Button
          kind="solid"
          disabled={
            !first ||
            first < '1900-01-01' ||
            first > '9900-12-31' ||
            !monthly ||
            !Number.isInteger(term) ||
            term < 1 ||
            term > 120
          }
          onClick={() =>
            change({
              first,
              source,
              monthly: monthly!,
              months: term,
              entries: [],
            })
          }
        >
          {tr('Start tracking')}
        </Button>
      </>
    )
  const info = payments(plan)
  const selected = info.rows[period],
    value = rupeeInput(record)
  function file(f?: File) {
    fail('')
    attach(undefined)
    if (!f) return
    if (
      f.size < 1 ||
      f.size > 4000000 ||
      !['image/png', 'image/jpeg', 'application/pdf'].includes(f.type)
    )
      return fail(tr('Use a PDF, JPG or PNG receipt under 4 MB.'))
    attach(f)
  }
  return (
    <div className="ledger">
      <div className="ledger-head">
        {[
          [tr('Expected'), info.total],
          [tr('Received'), info.received],
          [tr('Outstanding'), info.balance],
          [tr('Overdue'), info.overdue],
        ].map(([key, n]) => (
          <div key={key}>
            {key}
            <strong>{money(+n)}</strong>
          </div>
        ))}
      </div>
      <progress max={info.total} value={info.received} />
      <small>
        {tr(
          'Private on this device. Save the review to keep payments and receipts. History exports exclude attachment contents.',
        )}
      </small>
      {selected ? (
        <>
          <div className="split wrap">
            <h3>
              {tr('Instalment')} {period + 1}
            </h3>
            <Button onClick={() => change(plan)}>{tr('All payments')}</Button>
          </div>
          <div className="experiment">
            <b>
              {tr('Outstanding')} · {money(selected.remaining)}
            </b>
            <div className="pair">
              <label>
                {tr('Amount received')}
                <input
                  className="pick"
                  inputMode="numeric"
                  value={record}
                  onChange={(e) => input(e.target.value)}
                />
              </label>
              <label>
                {tr('Date received')}
                <input
                  className="pick"
                  type="date"
                  min="1900-01-01"
                  max={localDay()}
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                />
              </label>
            </div>
            {record && (!value || value > selected.remaining) && (
              <p className="error">
                {tr('Enter a whole amount up to the outstanding balance.')}
              </p>
            )}
            <label>
              {tr('Attach receipt')}
              <input
                className="pick"
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                onChange={(e) => file(e.target.files?.[0])}
              />
            </label>
            {error && <p className="error">{error}</p>}
            <Button
              kind="solid"
              disabled={
                !!error ||
                !value ||
                value > selected.remaining ||
                !day ||
                day < '1900-01-01' ||
                day > localDay()
              }
              onClick={() =>
                change({
                  ...plan,
                  entries: [
                    ...plan.entries,
                    {
                      period,
                      date: day,
                      receipt,
                      amount: value!,
                      id: crypto.randomUUID(),
                    },
                  ],
                })
              }
            >
              {tr('Record payment')}
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="split wrap">
            <strong>{tr('Instalments')}</strong>
            <Button
              onClick={() =>
                downloadFile(
                  new Blob([paymentHistory(plan)], { type: 'text/csv' }),
                  'Samjhauta-payments.csv',
                )
              }
            >
              <Download />
              {tr('Export history')}
            </Button>
          </div>
          <div className="pay-list">
            {info.rows.map((v) => (
              <div key={v.period} className="split wrap">
                <div>
                  <b>
                    #{v.period + 1} · {v.due}
                  </b>
                  <small>
                    {money(v.paid)} / {money(plan.monthly)}
                  </small>
                </div>
                <span
                  className={
                    'tag ' +
                    (v.overdue ? 'different' : v.remaining ? '' : 'consistent')
                  }
                >
                  {tr(v.status)}
                </span>
                <Button
                  disabled={!v.remaining}
                  aria-label={tr('Add payment') + ' ' + (v.period + 1)}
                  onClick={() => {
                    select(v.period)
                    input(String(v.remaining))
                    setDay(localDay())
                  }}
                >
                  <Plus />
                  {tr('Add')}
                </Button>
              </div>
            ))}
          </div>
          <b>{tr('Payment history')}</b>
          {plan.entries.length === 0 && <small>{tr('No payments yet.')}</small>}
          {plan.entries.map((e) => (
            <div key={e.id} className="split wrap">
              <div>
                <b>
                  #{e.period + 1} · {money(e.amount)}
                </b>
                <small>{e.date}</small>
              </div>
              {e.receipt && (
                <Button
                  kind="ghost"
                  onClick={() =>
                    downloadFile(
                      e.receipt!,
                      'Receipt-' +
                        (e.period + 1) +
                        '.' +
                        (e.receipt!.type === 'application/pdf'
                          ? 'pdf'
                          : e.receipt!.type === 'image/png'
                            ? 'png'
                            : 'jpg'),
                    )
                  }
                >
                  <Paperclip />
                  {tr('Receipt')}
                </Button>
              )}
              <Button
                aria-label={tr('Remove payment')}
                onClick={() => confirm(e.id)}
              >
                <Trash2 />
              </Button>
              {remove === e.id && (
                <div className="line wrap">
                  <Button
                    kind="danger"
                    onClick={() =>
                      change({
                        ...plan,
                        entries: plan.entries.filter((v) => v.id !== e.id),
                      })
                    }
                  >
                    {tr('Delete entry and receipt')}
                  </Button>
                  <Button onClick={() => confirm(undefined)}>
                    {tr('Cancel')}
                  </Button>
                </div>
              )}
            </div>
          ))}
          {!plan.entries.length && (
            <Button kind="ghost" onClick={() => change(undefined)}>
              {tr('Change schedule')}
            </Button>
          )}
        </>
      )}
    </div>
  )
}
