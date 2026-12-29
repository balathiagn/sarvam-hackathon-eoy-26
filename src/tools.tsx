import { Tracker } from './tracker'
import { tr } from './translate'
import { MapButton } from './map'
import { Practice } from './practice'
import { HandsFree } from './conversation'
import { useEffect, useState, useRef } from 'react'
import { ChevronsRight, AudioLines, Calculator, ArrowRight } from 'lucide-react'
import { type Review, type Lang, type Pair, request, money } from './model'
import { Recorder, useSpeech } from './voice'
import { Modal, Button, Busy } from './ui'
import { lateRule, simulate } from './checks'
export type Passage = {
  quote: string
  page: number
  title: string
  schedule?: { total: number; months: number; monthly: number }
}
export const revisedPassages = (rows: Pair[]) =>
  rows.flatMap((r) => (r.after ? [r.after] : []))
export function Proof({ item }: { item: Passage }) {
  return (
    <div className="evidence">
      <small>
        {tr(item.title)}
        {tr(' · Page ')}
        {item.page}
      </small>
      <blockquote translate="no">{item.quote}</blockquote>
    </div>
  )
}
export function WhatIf({
  items,
  lang,
  live,
  revised = false,
}: {
  items: Passage[]
  lang: Lang
  live: boolean
  revised?: boolean
}) {
  const [open, show] = useState(false)
  return (
    <>
      <Button
        onClick={() => {
          window.dispatchEvent(new Event('stop-lesson'))
          show(true)
        }}
      >
        <Calculator />
        {tr('What if?')}
      </Button>
      {open && (
        <Modal
          title={revised ? tr('What if? · Revised draft') : tr('What if?')}
          close={() => show(false)}
        >
          <Simulator items={items} lang={lang} live={live} />
        </Modal>
      )}
    </>
  )
}
function Simulator({
  items,
  lang,
  live,
}: {
  items: Passage[]
  lang: Lang
  live: boolean
}) {
  const schedules = items.filter((c) => c.schedule)
  const rules = items.filter((c) => lateRule(c.quote))
  const [plan, select] = useState(0),
    [paid, count] = useState(0),
    [partial, part] = useState(0),
    [days, delay] = useState(8)
  const term = schedules[plan],
    s = term?.schedule
  const rule = rules.length === 1 ? lateRule(rules[0].quote) : null
  const result = simulate(s, paid, partial, days, rule)
  const [q, type] = useState(''),
    [recording, lock] = useState(false),
    [busy, wait] = useState(false),
    [reply, set] = useState<{ answer: string; references: number[] }>(),
    [error, fail] = useState('')
  const speech = useSpeech(lang, live),
    ctrl = useRef<AbortController | null>(null)
  useEffect(() => () => ctrl.current?.abort(), [])
  function edit(v: string) {
    speech.stop()
    set(undefined)
    type(v)
    fail('')
  }
  async function run() {
    edit(q)
    wait(true)
    const signal = (ctrl.current = new AbortController()).signal
    try {
      const response = await request(
        'ask-drafts',
        {
          lang,
          query: q.trim(),
          scenario: true,
          passages: items.map(({ quote }) => ({ quote, draft: 'Original' })),
        },
        signal,
      )
      if (!signal.aborted) {
        set(response)
        speech.say(response.answer)
      }
    } catch (e) {
      if (!signal.aborted) fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <p className="note">
        {tr(
          'Try a hypothetical situation. These calculations do not change your review.',
        )}
      </p>
      {s && (
        <section className="experiment">
          {schedules.length > 1 && (
            <select
              aria-label={tr('Payment plan')}
              value={plan}
              onChange={(e) => {
                select(+e.target.value)
                count(0)
                part(0)
              }}
            >
              {schedules.map((c, i) => (
                <option value={i} key={i}>
                  {tr(c.title)} · {money(c.schedule?.total)}
                </option>
              ))}
            </select>
          )}
          <label>
            {tr('Full instalments received')}{' '}
            <b>
              {paid} / {s.months}
            </b>
            <input
              type="range"
              min={0}
              max={s.months}
              value={paid}
              onChange={(e) => {
                count(+e.target.value)
                part(0)
              }}
            />
          </label>
          {paid < s.months && (
            <label>
              {tr('Part of the next instalment ')}
              <b>{money(partial)}</b>
              <input
                type="range"
                min={0}
                max={s.monthly - 1}
                value={partial}
                onChange={(e) => part(+e.target.value)}
              />
            </label>
          )}
          <div className="figures" aria-live="polite">
            <div>
              {tr('Received')}
              <strong>{money(result.received)}</strong>
            </div>
            <div>
              {tr('Still outstanding')}
              <strong>{money(result.balance)}</strong>
            </div>
          </div>
          <details>
            <summary>{tr('Calculation and source')}</summary>
            <p>
              {money(s.total)} − ({paid} × {money(s.monthly)} + {money(partial)}
              )
            </p>
            <Proof item={term} />
          </details>
        </section>
      )}
      {rule ? (
        <section className="experiment">
          <label>
            {tr('Days late for one payment ')}
            <b>{days}</b>
            <input
              type="range"
              min={0}
              max={Math.max(45, rule.days + 5)}
              value={days}
              onChange={(e) => delay(+e.target.value)}
            />
          </label>
          <h3 aria-live="polite">
            {tr('Delay fee · ')}
            {money(result.fee)}
          </h3>
          <Proof item={rules[0]} />
        </section>
      ) : (
        <p className="note">
          {tr(
            'No single fixed late fee could be calculated. Check the wording for conditions.',
          )}
        </p>
      )}
      {live ? (
        <>
          <div className="line wrap">
            {[
              'What if a payment is missed?',
              'What if I cannot meet the deadline?',
            ].map((x) => (
              <button
                key={x}
                className="pill"
                disabled={busy || recording}
                onClick={() => edit(tr(x))}
              >
                {tr(x)}
              </button>
            ))}
          </div>
          <textarea
            aria-label={tr('What if question')}
            value={q}
            onChange={(e) => edit(e.target.value)}
            disabled={busy || recording}
            maxLength={1000}
            placeholder={tr('What if…?')}
          />
          <div className="line wrap">
            <Recorder
              lang={lang}
              asking
              onText={edit}
              onStart={speech.stop}
              lock={lock}
              disabled={busy}
            />
            {!recording && (
              <Button onClick={run} disabled={busy || !q.trim()}>
                {tr('Explore ')}
                <ArrowRight />
              </Button>
            )}
          </div>
          {busy && <Busy label={tr('Checking the wording')} />}
          {reply && (
            <>
              <div className="captions">
                <p lang={lang}>{reply.answer}</p>
                <Button kind="ghost" onClick={() => speech.say(reply.answer)}>
                  {speech.icon('Listen')}
                  {tr(' Listen')}
                </Button>
              </div>
              {reply.references.map((i) => (
                <Proof key={i} item={items[i]} />
              ))}
            </>
          )}
          {(error || speech.error) && (
            <p className="error">{tr(error || speech.error)}</p>
          )}
        </>
      ) : (
        <small>{tr('Connect Sarvam to ask a custom question.')}</small>
      )}
    </>
  )
}
export type ReviewProps = {
  r: Review
  live: boolean
  locked: boolean
  update: (r: Review) => void
  move: (i: number) => void
}
export function ReviewTools(
  props: ReviewProps & { revise: (indices: number[]) => void },
) {
  const { r, live, locked } = props
  return (
    <fieldset disabled={locked} className="review-tools">
      <MapButton r={r} move={props.move} revise={props.revise} />
      <HandsFree {...props} />
      <Practice {...props} />
      <Tracker r={r} update={props.update} />
      <Flags items={r.clauses} move={props.move} />
      <WhatIf items={r.clauses} lang={r.lang} live={live} />
    </fieldset>
  )
}

import { inspect } from './checks'
import { Flag, Download } from 'lucide-react'
import { downloadFile } from './insights'
export function Flags({
  items,
  move,
}: {
  items: Passage[]
  move?: (i: number) => void
}) {
  const [show, open] = useState(false)
  const findings = inspect(items)
  const [missing, filter] = useState(false)
  const subset = findings.filter((f) => (f.index == null) === missing)
  function save() {
    const lines = findings.map((f) =>
      [
        f.title,
        f.question,
        f.index == null
          ? 'Not found in extracted passages'
          : items[f.index].quote,
      ].join('\n'),
    )
    downloadFile(
      new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' }),
      'Discussion-points.txt',
    )
  }
  return (
    <>
      <Button
        onClick={() => {
          window.dispatchEvent(new Event('stop-lesson'))
          open(true)
        }}
      >
        <Flag />
        {tr('Red flags')}
      </Button>
      {show && (
        <Modal
          title={tr('Red flags and missing topics')}
          close={() => open(false)}
        >
          <p className="note">
            {tr(
              'These are questions to review. The checklist looks for wording in extracted passages and English explanations. A topic may appear elsewhere in the document.',
            )}
          </p>
          <div className="line wrap">
            <button
              className="pill"
              aria-pressed={!missing}
              onClick={() => filter(false)}
            >
              {tr('Review wording · ')}
              {findings.filter((f) => f.index != null).length}
            </button>
            <button
              className="pill"
              aria-pressed={missing}
              onClick={() => filter(true)}
            >
              {tr('Not found · ')}
              {findings.filter((f) => f.index == null).length}
            </button>
          </div>
          {!subset.length && (
            <p>{tr('No matches in this view. Read the full agreement.')}</p>
          )}
          {subset.map((f, i) => (
            <section className="experiment" key={i}>
              <h3>{tr(f.title)}</h3>
              <p>{tr(f.question)}</p>
              {f.index != null && (
                <>
                  <Proof item={items[f.index]} />
                  {move && (
                    <Button
                      onClick={() => {
                        open(false)
                        move(f.index!)
                      }}
                    >
                      {tr('Review this clause ')}
                      <ChevronsRight />
                    </Button>
                  )}
                </>
              )}
            </section>
          ))}
          <Button disabled={!findings.length} onClick={save}>
            <Download />
            {tr('Save all discussion points')}
          </Button>
        </Modal>
      )}
    </>
  )
}
