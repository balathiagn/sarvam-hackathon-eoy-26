import { tr } from './translate'
import { WhatIf, revisedPassages, Flags } from './tools'
import prepared from './changes.json'
import { AskDrafts } from './ask'
import { useState } from 'react'
import {
  CalendarDays,
  Headphones,
  ArrowRight,
  Download,
  ListChecks,
  Search,
  Volume2,
  Scale,
  ChartNoAxesCombined,
} from 'lucide-react'
import { money, type Lang, type Pair } from './model'
import {
  explanation,
  calendar,
  downloadFile,
  paidThrough,
  paymentDates,
  wordChanges,
} from './insights'
import { Player } from './player'
import { Quiz } from './quiz'
import { Button } from './ui'
import first from '../output/pdf/Sample-Wage-Settlement.pdf?url'
import second from '../output/pdf/Sample-Wage-Settlement-Revised.pdf?url'
export const documents = [first, second]
const title = (r: Pair) => r.after?.title || r.before?.title || 'Clause'
const lawyer = (r: Pair) => r.after?.lawyer || r.before?.lawyer
export function Impact({ rows }: { rows: Pair[] }) {
  const matches = rows.filter((r) => r.before?.schedule && r.after?.schedule)
  const a = matches[0]?.before?.schedule,
    b = matches[0]?.after?.schedule
  const [month, slide] = useState(Math.min(a?.months || 1, b?.months || 1))
  if (
    matches.length !== 1 ||
    !a ||
    !b ||
    (a.monthly === b.monthly && a.months === b.months)
  )
    return null
  const dates = rows
    .map((r) => paymentDates(r.after?.quote || '', b))
    .filter((d) => d.length)
  const months = Math.max(a.months, b.months)
  const delta = paidThrough(b, month) - paidThrough(a, month)
  const deltaLabel = (n: number, cash = true) =>
    (n > 0 ? '+' : n < 0 ? '−' : '') + (cash ? money(Math.abs(n)) : Math.abs(n))
  return (
    <section className="impact">
      <div className="line">
        <ChartNoAxesCombined />
        {tr('Payment impact')}
      </div>
      <div className="figGrid">
        {(
          [
            ['total', 'Total'],
            ['monthly', 'Per month'],
            ['months', 'Months'],
          ] as const
        ).map(([key, name]) => {
          const fmt = (v: number) => (key === 'months' ? v : money(v))
          return (
            <div key={key}>
              <div>
                {tr(name)}{' '}
                <span>{deltaLabel(b[key] - a[key], key !== 'months')}</span>
              </div>
              <strong>
                {fmt(a[key])} <ArrowRight /> {fmt(b[key])}
              </strong>
            </div>
          )
        })}
      </div>
      <div className="cashflow">
        <div>
          <div className="split">
            <label htmlFor="month">
              <b>
                {tr('Through month ')}
                {month}
              </b>
            </label>
            <span>{delta ? deltaLabel(delta) : tr('Same total')}</span>
          </div>
          <input
            aria-label={tr('Payment month')}
            id="month"
            type="range"
            min={1}
            max={months}
            value={month}
            onChange={(e) => slide(+e.target.value)}
          />
          <div className="split">
            <small>{tr('Month 1')}</small>
            <small>
              {tr('Month ')}
              {months}
            </small>
          </div>
        </div>
        <div aria-live="polite">
          {[a, b].map((s, i) => (
            <div className="bar" key={i}>
              <span>{i ? tr('Revised') : tr('Original')}</span>
              <div>
                <i
                  style={{
                    width:
                      (paidThrough(s, month) * 100) /
                        Math.max(a.total, b.total) +
                      '%',
                  }}
                />
              </div>
              <b>{money(paidThrough(s, month))}</b>
            </div>
          ))}
        </div>
      </div>
      <div className="split wrap">
        <small>
          {tr('Scheduled totals from the first instalment, excluding fees.')}
        </small>
        {dates.length === 1 && (
          <button
            className="line"
            onClick={() =>
              downloadFile(
                new Blob([calendar(dates[0])], { type: 'text/calendar' }),
                'Proposed-payments.ics',
              )
            }
          >
            <CalendarDays />
            {tr('Save ')}
            {dates[0].length}
            {tr(' tentative dates')}
          </button>
        )}
      </div>
    </section>
  )
}
export function Brief({
  rows,
  lang,
  example,
  live,
  clear,
  load,
  names,
}: {
  rows: Pair[]
  lang: Lang
  example: boolean
  live: boolean
  clear: () => void
  load: () => void
  names: string
}) {
  const changed = rows.filter((v) => v.state !== 'Unchanged')
  const [filter, choose] = useState('Differences'),
    [search, find] = useState(''),
    [track, play] = useState<number>(),
    [quiz, show] = useState(false)
  const matches = (r: Pair, f: string) =>
    f === 'All' ||
    (f === 'Differences' ? r.state !== 'Unchanged' : r.state === f)
  const visible = rows.filter(
    (r) =>
      matches(r, filter) &&
      [
        title(r),
        r.before?.quote,
        r.after?.quote,
        explanation(r, lang),
        lawyer(r),
      ]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  )
  const tracks = changed.map((v, i) => ({
    title: title(v),
    text: explanation(v, lang),
    english: example ? prepared[i].en : undefined,
    lawyer: lawyer(v),
    clip: v.clip,
    quote: [v.before?.quote, v.after?.quote].filter(Boolean).join(' → '),
  }))
  function download() {
    const out = [
      'Samjhauta · Draft comparison',
      names,
      'Discussion only. Check each source passage with a lawyer.',
      ...rows.map((v) =>
        [
          title(v) + ' · ' + v.state,
          ...[v.before, v.after].map(
            (c, i) =>
              (i ? 'Revised' : 'Original') +
              (c ? ' · p. ' + c.page + ' · ' + c.quote : ' · No match'),
          ),
          explanation(v, lang),
          lawyer(v) && 'Ask a lawyer · ' + lawyer(v),
        ]
          .filter(Boolean)
          .join('\n'),
      ),
    ]
    downloadFile(
      new Blob(['\uFEFF' + out.join('\n\n')], {
        type: 'text/plain;charset=utf-8',
      }),
      'Samjhauta-comparison.txt',
    )
  }
  return (
    <>
      <div className="split wrap">
        <h2>
          {changed.length} {changed.length === 1 ? 'difference' : 'differences'}
        </h2>
        <div className="line wrap">
          <Button kind="ghost" onClick={download}>
            <Download />
            {tr('Save brief')}
          </Button>
          <Button onClick={clear}>{tr('Start over')}</Button>
        </div>
      </div>
      {example ? (
        <div className="line wrap sources note">
          <span>{tr('Prepared example · Recorded Sarvam voice')}</span>
          {documents.map((url, i) => (
            <a
              key={url}
              href={url}
              download={i ? 'Revised.pdf' : 'Original.pdf'}
            >
              {i ? tr('Revised') : tr('Original')} PDF
            </a>
          ))}
          {live && (
            <button onClick={load}>
              {tr('Load both for live analysis ')}
              <ArrowRight />
            </button>
          )}
        </div>
      ) : (
        <p className="note">
          {names}
          {tr(' · Only extracted passages are compared.')}
        </p>
      )}
      <div className="line wrap brief-actions">
        {!!changed.length && (
          <Button kind="solid" onClick={() => play(0)}>
            <Headphones />
            {tr('Play all changes')}
          </Button>
        )}
        {example && (
          <Button onClick={() => show(true)}>
            <ListChecks />
            {tr('Check yourself')}
          </Button>
        )}
        <Flags items={revisedPassages(rows)} />
        <WhatIf items={revisedPassages(rows)} live={live} lang={lang} revised />
        {live && <AskDrafts lang={lang} rows={rows} />}
      </div>
      <Impact rows={rows} />
      <div className="split wrap filters">
        <div className="line wrap">
          {[
            'Differences',
            'Changed',
            'Added',
            'Removed',
            'Unchanged',
            'All',
          ].map((f) => (
            <button
              className="pill"
              key={f}
              aria-pressed={f === filter}
              onClick={() => choose(f)}
            >
              {tr(f)} {rows.filter((r) => matches(r, f)).length}
            </button>
          ))}
        </div>
        <label className="line search">
          <Search />
          <input
            type="search"
            value={search}
            placeholder={tr('Find a term')}
            aria-label={tr('Search passages')}
            onChange={(e) => find(e.target.value)}
          />
        </label>
      </div>
      {!visible.length && (
        <div className="panel">
          <p>{tr('No passages match this view.')}</p>
          <Button
            onClick={() => {
              find('')
              choose('All')
            }}
          >
            {tr('Show all passages')}
          </Button>
        </div>
      )}
      {visible.map((v, i) => {
        const tokens = wordChanges(v.before?.quote || '', v.after?.quote || '')
        return (
          <article className="panel report comparison" key={rows.indexOf(v)}>
            <div className="split wrap">
              <h3>{tr(title(v))}</h3>
              <span className={'tag ' + v.state}>{tr(v.state)}</span>
            </div>
            <div className="pair">
              {[v.before, v.after].map((c, j) => (
                <div key={j}>
                  <b>
                    {j ? tr('Revised') : tr('Original')}{' '}
                    {c && ' · Page ' + c.page}
                  </b>
                  <p>
                    {c
                      ? tokens[j].map(({ word, changed }, k) => (
                          <span key={k}>
                            {k ? ' ' : ''}
                            {changed && v.state === 'Changed' ? (
                              <mark>{word}</mark>
                            ) : (
                              word
                            )}
                          </span>
                        ))
                      : tr('No matching clause found.')}
                  </p>
                </div>
              ))}
            </div>
            {v.state !== 'Unchanged' && (
              <>
                <p lang={lang}>{explanation(v, lang)}</p>
                <div className="line wrap">
                  <Button kind="ghost" onClick={() => play(changed.indexOf(v))}>
                    <Volume2 />
                    {tr('Listen')}
                  </Button>
                  {lawyer(v) && (
                    <details>
                      <summary>
                        <Scale />
                        {tr(' Ask a lawyer')}
                      </summary>
                      <p>{tr(lawyer(v) || '')}</p>
                    </details>
                  )}
                </div>
              </>
            )}
          </article>
        )
      })}
      {track != null && (
        <Player
          tracks={tracks}
          start={track}
          lang={lang}
          close={() => play(undefined)}
        />
      )}
      {quiz && <Quiz rows={rows} lang={lang} close={() => show(false)} />}
    </>
  )
}
