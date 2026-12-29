import { tr } from './translate'
import { useState, useRef, useEffect } from 'react'
import { GraduationCap, RotateCcw } from 'lucide-react'
import { type ReviewProps, Proof } from './tools'
import { request, type Attempt, money } from './model'
import { useSpeech, Recorder } from './voice'
import { Button, Modal, Busy } from './ui'
export function Practice(props: ReviewProps) {
  const [show, open] = useState(false)
  return (
    <>
      <Button
        onClick={() => {
          window.dispatchEvent(new Event('stop-lesson'))
          open(true)
        }}
      >
        <GraduationCap />
        {tr('Practice')}
      </Button>
      {show && (
        <Modal title={tr('Scenario challenge')} close={() => open(false)}>
          <Challenge {...props} />
        </Modal>
      )}
    </>
  )
}
type Exercise = { question: string; paid?: number }
type Mark = Attempt & {
  math?: { total: number; monthly: number; paid: number; balance: number }
}
function Challenge({ r, live, update }: ReviewProps) {
  const [index, select] = useState(r.index),
    [busy, wait] = useState(false),
    [recording, lock] = useState(false),
    [q, set] = useState<Exercise>(),
    [error, fail] = useState(''),
    [text, type] = useState(''),
    [result, grade] = useState<Mark>()
  const lang = r.lang,
    c = r.clauses[index],
    voice = useSpeech(lang, live),
    ctrl = useRef<AbortController | null>(null)
  useEffect(() => () => ctrl.current?.abort(), [])
  function reset() {
    voice.stop()
    type('')
    fail('')
    grade(undefined)
  }
  async function run(check = false) {
    voice.stop()
    fail('')
    wait(true)
    const signal = (ctrl.current = new AbortController()).signal
    try {
      if (!check) {
        reset()
        set(undefined)
        const next = await request<Exercise>(
          'scenario',
          {
            quote: c.quote,
            lang,
            round: c.practice?.length || 0,
            previous: c.practice?.at(-1)?.question,
          },
          signal,
        )
        if (signal.aborted) return
        set(next)
        voice.say(next.question, 'scenario')
      } else if (q) {
        const a = await request<Mark>(
          'grade',
          { quote: c.quote, ...q, answer: text.trim(), lang },
          signal,
        )
        if (signal.aborted) return
        grade(a)
        const attempt = {
          question: q.question,
          answer: text.trim(),
          state: a.state,
          feedback: a.feedback,
        }
        update({
          ...r,
          clauses: r.clauses.map((v, i) =>
            i === index
              ? { ...v, practice: [...(v.practice || []), attempt] }
              : v,
          ),
        })
        voice.say(a.feedback, 'solution')
      }
    } catch (e) {
      if (!signal.aborted) fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <select
        className="pick"
        aria-label={tr('Practice clause')}
        disabled={busy || recording}
        value={index}
        onChange={(e) => {
          reset()
          set(undefined)
          select(+e.target.value)
        }}
      >
        {r.clauses.map((v, i) => (
          <option key={v.id} value={i}>
            {i + 1}. {tr(v.title)}
          </option>
        ))}
      </select>
      {!q && (
        <p>
          {tr(
            'Apply this clause to a hypothetical situation. Your practice answers appear separately on the understanding map.',
          )}
        </p>
      )}
      {!live && (
        <p className="note">
          {tr('Connect Sarvam to generate and check practice questions.')}
        </p>
      )}
      {q && (
        <>
          <h3 lang={lang}>{q.question}</h3>
          <Button
            kind="ghost"
            disabled={busy || recording}
            onClick={() => voice.say(q.question, 'scenario')}
          >
            {voice.icon('scenario')}
            {tr('Listen to scenario')}
          </Button>
          {!result && (
            <>
              <textarea
                placeholder={tr('Your answer')}
                aria-label={tr('Scenario answer')}
                value={text}
                maxLength={1000}
                disabled={busy || recording}
                onChange={(e) => type(e.target.value)}
              />
              <div className="line wrap">
                <Recorder
                  lang={lang}
                  asking={false}
                  disabled={busy}
                  onStart={voice.stop}
                  lock={lock}
                  onText={type}
                />
                {!recording && (
                  <Button
                    disabled={!text.trim() || busy}
                    onClick={() => run(true)}
                  >
                    {tr('Check scenario')}
                  </Button>
                )}
              </div>
            </>
          )}
          {result && (
            <>
              <div className="captions">
                <b>
                  {result.state === 'consistent'
                    ? tr('Matches the draft')
                    : result.state === 'unclear'
                      ? tr('Needs clarification')
                      : tr('Look again at the wording')}
                </b>
                <p lang={lang}>{result.feedback}</p>
                {result.math && (
                  <p>
                    {money(result.math.total)} − {result.math.paid} ×{' '}
                    {money(result.math.monthly)} = {money(result.math.balance)}
                  </p>
                )}
              </div>
              <Proof item={c} />
              <Button onClick={reset}>
                <RotateCcw />
                {tr('Try this again')}
              </Button>
            </>
          )}
        </>
      )}
      {!q || result ? (
        <Button kind="solid" disabled={!live || busy} onClick={() => run()}>
          {q ? tr('New challenge') : tr('Generate scenario')}
        </Button>
      ) : null}
      {busy && <Busy label={tr('Checking the passage')} />}
      {(error || voice.error) && (
        <p role="alert" className="error">
          {tr(error || voice.error)}
        </p>
      )}
    </>
  )
}
