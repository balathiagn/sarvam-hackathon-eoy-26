import { tr } from './translate'
import { Levels } from './levels'
import { ReviewTools } from './tools'
import './tools.css'
import { CheckAmount } from './math'
import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileDown,
  FileText,
  MessageCircleQuestion,
  Keyboard,
  Pin,
  PinOff,
  Headphones,
  NotebookPen,
  RefreshCw,
  Speech,
  Bookmark,
  BookmarkCheck,
  Scale,
  Languages,
  AlertCircle,
} from 'lucide-react'
import { motion } from 'motion/react'
import {
  latest,
  stats,
  local,
  request,
  money,
  keyFacts,
  forExport,
  questionsFor,
  languages,
  pack,
  type Review,
  type Clause,
  type Attempt,
} from './model'
import { Player } from './player'
import { downloadFile } from './insights'
import { Source } from './document'
import { Recorder, useSpeech } from './voice'
import { Button, Busy } from './ui'

const labels = {
  different: 'Different from draft',
  consistent: 'Matched',
  unclear: 'Needs clarification',
}
function Badge({ item }: { item: Clause }) {
  const last = latest(item)
  if (!last) return <span className="tag">{tr('Not reviewed')}</span>
  return (
    <span className={'tag ' + last.state}>
      {last.state === 'consistent' &&
      item.attempts?.some((a) => a.state !== 'consistent')
        ? tr('Clarified')
        : tr(labels[last.state])}
    </span>
  )
}
function Timeline({ item: c }: { item: Clause }) {
  if (!c.schedule) return null
  const { months, monthly, total } = c.schedule
  return (
    <div className="timeline">
      <b>
        {months} × {money(monthly)} = {money(total)}
      </b>
      <div className="ticks">
        {Array.from({ length: Math.min(months, 12) }, (_, i) => (
          <div key={i}>
            <span />
            {i + 1}
          </div>
        ))}
      </div>
      <small>
        {months > 12 ? tr('First 12 instalments') : tr('Monthly instalments')}
      </small>
    </div>
  )
}
function Teach({
  r,
  c,
  change,
  move,
  live,
  locked,
  lock,
}: {
  r: Review
  c: Clause
  change: (next: Clause) => void
  move: (i: number) => void
  live: boolean
  locked: boolean
  lock: (b: boolean) => void
}) {
  const [text, setText] = useState(''),
    [error, setError] = useState(''),
    [typing, type] = useState(false),
    [mode, setMode] = useState<'answer' | 'ask'>('answer'),
    [show, setShow] = useState(false),
    [working, busy] = useState(false),
    [retry, setRetry] = useState(false)
  const [writing, edit] = useState(false)
  const audio = useSpeech(r.lang, live)
  const prev = latest(c),
    last = retry ? undefined : prev
  const q = (retry && prev?.follow) || c.question
  const fixed =
    !live && r.sample === 0 && r.index === 0 && r.lang === 'ta' && !retry
  const speakQuestion = () =>
    audio.say(q, 'Question', fixed ? '/ask.wav' : undefined)
  const explain = () => {
    setShow(true)
    audio.say(c.plain, 'Explain', fixed ? '/clarify.wav' : undefined)
  }
  const command = (s: string) => {
    const cmd = s
      .trim()
      .replace(/[?.!।]+$/, '')
      .toLowerCase()
    const commands = pack(r.lang)?.commands.split(' · ') || []
    if (
      [
        commands[0],
        'next',
        'next clause',
        'அடுத்து',
        'அடுத்தது',
        'अगला',
      ].includes(cmd)
    )
      return move(r.index + 1)
    if (
      [
        commands[1],
        'previous',
        'previous clause',
        'முந்தையது',
        'पिछला',
      ].includes(cmd)
    )
      return move(Math.max(0, r.index - 1))
    if ([commands[2], 'repeat', 'மீண்டும்', 'दोहराएं', 'दोहराएँ'].includes(cmd))
      return speakQuestion()
    if ([commands[3], 'explain', 'விளக்கு', 'समझाओ'].includes(cmd))
      return explain()
    setText(s)
    type(true)
  }
  const reset = () => {
    setError('')
    audio.stop()
  }
  async function submit() {
    if (!text.trim() || locked) return
    reset()
    busy(true)
    lock(true)
    const answer = text.trim()
    try {
      const { chat, attempts, practice, note, flagged, ...item } = c
      if (mode === 'ask') {
        const data = await request('ask', {
          lang: r.lang,
          item,
          query: answer,
          conversation: chat || [],
        })
        change({ ...c, chat: [...(chat || []), { query: answer, ...data }] })
        audio.say(data.answer, 'Reply')
      } else {
        const data: Attempt = await request('answer', {
          lang: r.lang,
          item: { ...item, question: q, askEnglish: retry ? q : c.askEnglish },
          answer,
          history: attempts || [],
        })
        change({
          ...c,
          attempts: [...(attempts || []), { ...data, question: q, answer }],
        })
        setShow(false)
        setRetry(false)
        audio.say(data.feedback, 'Feedback')
      }
      type(false)
      setText('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      busy(false)
      lock(false)
    }
  }
  const asking = mode === 'ask'
  const toggle = () => {
    reset()
    setText('')
    type(false)
    setMode(asking ? 'answer' : 'ask')
  }
  const a = c.schedule
  return (
    <div className="panel teach">
      <div className="split">
        <span className="eyebrow">
          <Speech /> {languages[r.lang]} · {r.index + 1}
          {tr(' of ')}
          {r.clauses.length}
        </span>
        <button
          className="speed"
          onClick={audio.slow}
          disabled={locked}
          aria-label={tr('Toggle slow playback')}
        >
          {audio.speed}×
        </button>
      </div>
      {asking ? (
        <>
          <h2>{tr('Ask about this clause')}</h2>
          <p>{tr('Your questions stay tied to the highlighted passage.')}</p>
          {c.chat?.map((v, i) => (
            <div className="chat" key={i}>
              <b>{v.query}</b>
              <p>{v.answer}</p>
              {v.quote && <q>{v.quote}</q>}
              <Button
                kind="ghost"
                onClick={() => audio.say(v.answer, 'Listen' + i)}
                disabled={locked}
              >
                {audio.icon('Listen' + i)}
                {tr(' Listen')}
              </Button>
            </div>
          ))}
        </>
      ) : last ? (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="response"
        >
          <Badge item={c} />
          <p className="transcript">“{last.answer}”</p>
          {a && (
            <div className="figures">
              {[
                ['Your answer', last.monthly, last.total, last.months],
                ['Draft', a.monthly, a.total, a.months],
              ].map(([label, monthly, total, months]) => (
                <div key={label}>
                  <small>{tr(String(label))}</small>
                  <strong>{money(monthly as number)}</strong>
                  {tr('per month')}
                  <span>
                    {money(total as number)}
                    {tr(' total')}
                  </span>
                  <span>
                    {months ? months + tr(' months') : tr('Duration unclear')}
                  </span>
                </div>
              ))}
            </div>
          )}
          <p className="feedback" lang={r.lang}>
            {last.feedback}
          </p>
          <Button
            kind="ghost"
            onClick={() => audio.say(last.feedback, 'Feedback')}
            disabled={locked}
          >
            {audio.icon('Feedback')}
            {tr(' Hear explanation')}
          </Button>
          <Timeline item={c} />
          {last.state !== 'consistent' && <p lang={r.lang}>{last.follow}</p>}
          <div className="line wrap">
            <Button
              kind={last.state === 'consistent' ? 'outline' : 'solid'}
              onClick={() => {
                reset()
                setRetry(true)
              }}
              disabled={locked}
            >
              <RefreshCw />
              {tr('Try again')}
            </Button>
            <Button disabled={!live || locked} onClick={toggle}>
              <MessageCircleQuestion />
              {tr('Ask a question')}
            </Button>
          </div>
        </motion.div>
      ) : (
        <>
          <h2 lang={r.lang}>{q}</h2>
          {r.lang !== 'en' && !retry && (
            <p className="muted">{tr(c.askEnglish)}</p>
          )}
          <div className="line wrap">
            <Button disabled={locked} kind="ghost" onClick={speakQuestion}>
              {audio.icon('Question')}
              {tr('Listen to question')}
            </Button>
            <Button disabled={locked} kind="ghost" onClick={explain}>
              <Languages />
              {tr('Explain')}
            </Button>
            <CheckAmount
              c={c}
              lang={r.lang}
              disabled={locked}
              stop={audio.stop}
            />
          </div>
          {show && (
            <div className="hint">
              <Levels {...{ live, c, audio, locked }} lang={r.lang} />
              <Timeline item={c} />
            </div>
          )}
        </>
      )}
      {(!last || asking) && (
        <>
          {typing && (
            <textarea
              aria-label={asking ? tr('Your question') : tr('Your answer')}
              placeholder={
                asking
                  ? tr('What would you like to know?')
                  : tr('In your own words…')
              }
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={locked}
              autoFocus
            />
          )}
          {working ? (
            <Busy
              label={
                asking
                  ? tr('Finding the relevant wording…')
                  : tr('Checking your answer…')
              }
            />
          ) : (
            <div className="line wrap actions">
              {typing && (
                <Button
                  kind="solid"
                  disabled={locked || !text.trim()}
                  onClick={submit}
                >
                  {asking ? tr('Ask question') : tr('Check answer')}
                  <ArrowRight />
                </Button>
              )}
              <Recorder
                key={mode}
                lang={r.lang}
                asking={asking}
                disabled={!live}
                onText={command}
                onStart={reset}
                lock={lock}
              />
              {!typing && !locked && (
                <Button disabled={!live} onClick={() => type(true)}>
                  <Keyboard />
                  {asking ? tr('Type question') : tr('Type answer')}
                </Button>
              )}
            </div>
          )}
          {live ? (
            <>
              <p className="note">
                {typing
                  ? tr('Edit the transcript before sending it for comparison.')
                  : tr(
                      'Speak for up to 25 seconds. Audio goes to Sarvam for transcription.',
                    )}
              </p>
              <Button kind="ghost" disabled={locked} onClick={toggle}>
                <MessageCircleQuestion />
                {asking ? tr('Back to review') : tr('Ask a question')}
              </Button>
              <details>
                <summary>{tr('Voice commands')}</summary>
                <p>
                  {pack(r.lang)?.commands ||
                    local(
                      r.lang,
                      'Next, Previous, Repeat, Explain',
                      'அடுத்து · முந்தையது · மீண்டும் · விளக்கு',
                      'अगला · पिछला · दोहराएँ · समझाओ',
                    )}
                </p>
              </details>
            </>
          ) : (
            <p className="note">
              {tr(
                'Sample mode. Use Explain to explore the terms. Set a Sarvam key to check your own answers.',
              )}
            </p>
          )}
        </>
      )}
      {(error || audio.error) && (
        <p className="error" role="alert">
          {tr(error || audio.error)}
        </p>
      )}
      {c.attempts && (
        <details>
          <summary>
            {tr('Answer history (')}
            {c.attempts.length})
          </summary>
          {c.attempts.map((a, i) => (
            <p key={i}>
              {a.question || c.question}
              <br />
              {tr(labels[a.state])} · {a.answer}
            </p>
          ))}
        </details>
      )}
      <div className="legal">
        <b>
          <Scale />
          {tr('Ask your lawyer')}
        </b>
        {tr(c.lawyer)}
        <div className="line wrap pin-tools">
          <Button
            disabled={locked}
            aria-pressed={!!c.flagged}
            onClick={() => change({ ...c, flagged: !c.flagged })}
          >
            {c.flagged ? <PinOff /> : <Pin />}
            {c.flagged ? tr('Unpin question') : tr('Pin for lawyer')}
          </Button>
          <Button
            kind="ghost"
            disabled={locked}
            onClick={() => edit((x) => !x)}
          >
            <NotebookPen />
            {writing
              ? tr('Close note')
              : c.note
                ? tr('Edit note')
                : tr('Add note')}
          </Button>
        </div>
        {writing && (
          <div className="private-note">
            <textarea
              maxLength={800}
              rows={3}
              autoFocus
              aria-label={tr('Private note')}
              value={c.note || ''}
              placeholder={tr('What should your lawyer know?')}
              disabled={locked}
              onChange={(e) => change({ ...c, note: e.target.value })}
            />
            <small>
              {tr(
                'Included in your report on this device. Never sent to Sarvam.',
              )}
            </small>
          </div>
        )}
        {!writing && c.note && <p className="private-note">{c.note}</p>}
      </div>
    </div>
  )
}
export function Workspace({
  r,
  update,
  live,
  home,
  report,
  kept,
  saving,
  save,
  setLocked,
  locked,
}: {
  r: Review
  update: (r: Review) => void
  live: boolean
  home: () => void
  report: () => void
  kept: boolean
  saving: boolean
  save: () => void
  setLocked: (v: boolean) => void
  locked: boolean
}) {
  const [guide, listen] = useState(false)
  const [tab, setTab] = useState(2)
  const c = r.clauses[r.index]
  const move = (i: number) => {
    if (i >= r.clauses.length) return report()
    update({ ...r, index: i })
    setTab(2)
  }
  function change(item: Clause) {
    update({
      ...r,
      clauses: r.clauses.map((x) => (x.id === item.id ? item : x)),
    })
  }
  const [queue, revise] = useState<number[]>([])
  const position = queue.indexOf(r.index)
  const done = r.clauses.length - stats(r).unseen
  return (
    <main className="wide">
      {guide && (
        <Player
          lang={r.lang}
          close={() => listen(false)}
          tracks={r.clauses.map((c) => ({
            title: c.title,
            text: c.plain,
            english: c.english,
            lawyer: c.lawyer,
            quote: c.quote,
          }))}
        />
      )}
      <div className="workspace-head">
        <Button
          className="icon"
          kind="ghost"
          aria-label={tr('Back home')}
          disabled={locked}
          onClick={home}
        >
          <ArrowLeft />
        </Button>
        <h1>{tr(r.title)}</h1>
        <div className="line">
          {live && (
            <Button onClick={() => listen(true)} disabled={locked}>
              <Headphones />
              {tr('Listen to all')}
            </Button>
          )}
          <Button onClick={save} disabled={locked || saving}>
            {kept ? <BookmarkCheck /> : <Bookmark />}
            {saving ? tr('Saving…') : kept ? tr('Saved') : tr('Save review')}
          </Button>
          <Button kind="solid" onClick={report} disabled={locked}>
            <FileText />
            {tr('Report')}
          </Button>
        </div>
      </div>
      <ReviewTools
        {...{ r, live, locked, update, move }}
        revise={(indices) => {
          revise(indices)
          move(indices[0])
        }}
      />
      {position >= 0 && (
        <div className="split wrap retry-line">
          <b>
            {tr('Revisit · ')}
            {position + 1} / {queue.length}
          </b>
          <div className="line wrap">
            <Button disabled={locked} kind="ghost" onClick={() => revise([])}>
              {tr('Exit revisit')}
            </Button>
            <Button
              disabled={locked}
              onClick={() => {
                if (position + 1 < queue.length) move(queue[position + 1])
                else {
                  revise([])
                  report()
                }
              }}
            >
              {position + 1 === queue.length
                ? tr('Finish revisit')
                : tr('Next priority')}{' '}
              <ArrowRight />
            </Button>
          </div>
        </div>
      )}
      {r.warnings.map((w) => (
        <p className="error" key={w}>
          {tr(w)}
        </p>
      ))}
      <div className="tabs">
        {['Clauses', 'Draft', 'Voice review'].map((t, i) => (
          <button
            key={i}
            disabled={locked}
            aria-pressed={tab === i}
            onClick={() => setTab(i)}
          >
            {tr(t)}
          </button>
        ))}
      </div>
      <div className={'workspace tab' + tab}>
        <aside className="panel list">
          <div className="split">
            <b>{tr('Clauses')}</b>
            <small>
              {done}/{r.clauses.length}
              {tr(' reviewed')}
            </small>
          </div>
          <progress value={done} max={r.clauses.length} />
          {r.clauses.map((x, i) => (
            <button
              key={x.id}
              disabled={locked}
              aria-current={i === r.index}
              onClick={() => move(i)}
            >
              <span className={'status-dot ' + latest(x)?.state}>
                {latest(x)?.state === 'consistent' ? (
                  <Check />
                ) : latest(x) ? (
                  <AlertCircle />
                ) : (
                  i + 1
                )}
              </span>
              <div>
                {tr(x.title)}
                <small>
                  {tr(x.category)}
                  {tr(' · p. ')}
                  {x.page}{' '}
                  {x.flagged ? tr(' · Pinned') : x.note ? tr(' · Note') : ''}
                </small>
              </div>
            </button>
          ))}
        </aside>
        <Source r={r} c={c} />
        <Teach
          key={c.id}
          {...{ r, c, change, move, live, locked }}
          lock={setLocked}
        />
      </div>
      <div className="split step">
        <Button disabled={locked || !r.index} onClick={() => move(r.index - 1)}>
          <ArrowLeft />
          {tr('Previous')}
        </Button>
        <Button
          disabled={locked}
          kind="solid"
          onClick={() => move(r.index + 1)}
        >
          {r.index === r.clauses.length - 1
            ? tr('View report')
            : tr('Next clause')}
          <ArrowRight />
        </Button>
      </div>
    </main>
  )
}
export function Report({
  r,
  back,
  open,
}: {
  r: Review
  back: () => void
  open: (i: number) => void
}) {
  const [personal, include] = useState(true)
  const [focus, filter] = useState(false)
  const pending = (c: Clause) =>
    !!(
      c.flagged ||
      c.note?.trim() ||
      (latest(c) && latest(c)?.state !== 'consistent')
    )
  const count = r.clauses.filter(pending).length
  const [loading, set] = useState(false),
    [error, fail] = useState('')
  async function download() {
    set(true)
    fail('')
    try {
      const blob = await request<Blob>('report', {
        review: forExport(r, personal),
      })
      downloadFile(
        blob,
        personal ? 'Samjhauta-review.pdf' : 'Samjhauta-passages.pdf',
      )
    } catch (e) {
      fail((e as Error).message)
    } finally {
      set(false)
    }
  }
  const counts = stats(r)
  return (
    <main className="medium">
      <Button kind="ghost" onClick={back}>
        <ArrowLeft />
        {tr('Back to review')}
      </Button>
      <div className="split wrap">
        <h1>{tr('Your review')}</h1>
        <Button kind="solid" onClick={download} disabled={loading}>
          <FileDown />
          {loading ? tr('Preparing…') : tr('Download PDF')}
        </Button>
      </div>
      <p>
        {tr(r.title)} · {languages[r.lang]}
      </p>
      {r.warnings.map((w) => (
        <p key={w}>{tr(w)}</p>
      ))}
      {error && (
        <p className="error">
          {tr(error)}{' '}
          <button onClick={() => window.print()}>{tr('Print report')}</button>
        </p>
      )}
      <div className="metrics">
        {['Matched', 'Clarified', 'Needs review', 'Not reviewed'].map(
          (s, i) => (
            <div key={s}>
              <strong>{Object.values(counts)[i]}</strong>
              {tr(s)}
            </div>
          ),
        )}
      </div>
      <section className="panel prepare">
        <h3 className="line">
          <Scale />
          {tr('Prepare for your lawyer')}
        </h3>
        <p>
          {count
            ? count + ' clauses with pins, notes or unresolved answers.'
            : tr(
                'Pin questions during your review or take the complete question list.',
              )}
        </p>
        <label className="line">
          <input
            type="checkbox"
            checked={personal}
            onChange={(e) => include(e.target.checked)}
          />
          {tr('Include personal notes, answers and chats in downloads')}
        </label>
        <small>
          {personal
            ? tr('Question lists contain only questions and your notes.')
            : tr(
                'PDF keeps source quotes, pins and explanations. Check for personal details in the original wording.',
              )}
        </small>
        <div className="line wrap">
          <Button
            onClick={() =>
              downloadFile(
                new Blob(['\uFEFF' + questionsFor(r, personal)], {
                  type: 'text/plain;charset=utf-8',
                }),
                'Samjhauta-questions.txt',
              )
            }
          >
            <FileDown />
            {tr('Save questions')}
          </Button>
          {!!count && (
            <Button onClick={() => filter((x) => !x)} aria-pressed={focus}>
              <Pin />
              {focus ? tr('Show all clauses') : tr('Show discussion list')}
            </Button>
          )}
        </div>
      </section>
      {r.clauses.map(
        (c, i) =>
          (!focus || pending(c)) && (
            <article key={c.id} className="panel report">
              <div className="split wrap">
                <h3>
                  {i + 1}. {tr(c.title)}{' '}
                  {c.flagged && <span className="tag">{tr('Pinned')}</span>}
                </h3>
                <Badge item={c} />
              </div>
              <blockquote>
                “{c.quote}
                {tr('” · p. ')}
                {c.page}
              </blockquote>
              <p>{c.plain}</p>
              {r.lang !== 'en' && <p>{c.english}</p>}
              {keyFacts(c).length > 0 && (
                <p className="note">{keyFacts(c).join(' · ')}</p>
              )}
              {personal && c.note && (
                <p className="private-note">
                  <b>{tr('My note')}</b> · {c.note}
                </p>
              )}
              {personal && latest(c) && (
                <>
                  <p>
                    <b>{tr('Your answer')}</b> · {latest(c)?.answer}
                  </p>
                  <p>{latest(c)?.feedback}</p>
                </>
              )}
              <Timeline item={c} />
              {personal &&
                c.chat?.map((entry, i) => (
                  <div key={i} className="chat">
                    <b>{entry.query}</b>
                    <p>{entry.answer}</p>
                    {entry.quote && <q>{entry.quote}</q>}
                  </div>
                ))}
              <div className="legal">
                <b>
                  <Scale />
                  {tr('Ask your lawyer')}
                </b>
                {tr(c.lawyer)}
              </div>
              <Button kind="ghost" onClick={() => open(i)}>
                {tr('Review clause ')}
                <ArrowRight />
              </Button>
            </article>
          ),
      )}
    </main>
  )
}
