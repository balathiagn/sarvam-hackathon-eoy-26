import { tr } from './translate'
import { useState } from 'react'
import { Calculator, RotateCcw } from 'lucide-react'
import { Button, Modal } from './ui'
import { money, type Clause, type Lang } from './model'
import { rupeeInput } from './insights'
export function CheckAmount({
  c,
  lang,
  disabled,
  stop,
}: {
  c: Clause
  lang: Lang
  disabled: boolean
  stop: () => void
}) {
  const [open, show] = useState(false),
    [value, type] = useState(''),
    [showing, result] = useState(false)
  const amount = rupeeInput(value)
  const s = c.schedule
  if (!s) return null
  const reset = () => {
    result(false)
    type('')
  }
  return (
    <>
      <Button
        disabled={disabled}
        kind="ghost"
        onClick={() => {
          stop()
          reset()
          show(true)
        }}
      >
        <Calculator />
        {tr('Check my maths')}
      </Button>
      {open && (
        <Modal title={tr('Monthly or total?')} close={() => show(false)}>
          <h3 lang={lang}>{c.question}</h3>
          <p>{c.quote}</p>
          <form
            className="amount"
            onSubmit={(e) => {
              e.preventDefault()
              if (amount) result(true)
            }}
          >
            <label htmlFor="monthly">{tr('Your estimate for one month')}</label>
            <div className="line">
              <span>₹</span>
              <input
                id="monthly"
                inputMode="numeric"
                placeholder={tr('Enter whole rupees')}
                autoFocus
                value={value}
                maxLength={18}
                onChange={(e) => {
                  type(e.target.value)
                  result(false)
                }}
              />
              <Button disabled={!amount} kind="solid">
                {tr('Compare')}
              </Button>
            </div>
            {value && !amount && (
              <small>
                {tr('Enter a positive whole amount, for example 10,000.')}
              </small>
            )}
          </form>
          {showing && amount && (
            <div role="status" className="captions">
              <h3>
                {amount === s.monthly
                  ? tr('Matches the monthly figure')
                  : amount === s.total
                    ? tr('That is the full amount')
                    : tr('The monthly figures differ')}
              </h3>
              <p>
                {tr('Your estimate · ')}
                {money(amount)} × {s.months} = {money(amount * s.months)}
              </p>
              <p>
                {tr('Draft · ')}
                {money(s.monthly)} × {s.months} = {money(s.total)}
              </p>
              {amount !== s.monthly && (
                <p>
                  <b>
                    {tr('Over ')}
                    {s.months}
                    {tr(' months, your estimate is')}{' '}
                    {money(Math.abs(amount * s.months - s.total))}{' '}
                    {amount > s.monthly ? 'higher' : 'lower'}.
                  </b>
                </p>
              )}
              <p lang={lang}>{c.plain}</p>
              <Button kind="ghost" onClick={reset}>
                <RotateCcw />
                {tr('Try another amount')}
              </Button>
            </div>
          )}
          <small>
            {tr(
              'This calculation stays on this device and does not change the review.',
            )}
          </small>
        </Modal>
      )}
    </>
  )
}
