import { tr } from './translate'
import { useEffect, useRef, useState } from 'react'
import { MessageCircleQuestion, ArrowRight } from 'lucide-react'
import { Button, Busy, Modal } from './ui'
import { languages, type Lang, type Pair, request } from './model'
import { Recorder, useSpeech } from './voice'

export function AskDrafts({ rows, lang }: { rows: Pair[]; lang: Lang }) {
  const [open, show] = useState(false)
  return (
    <>
      <Button onClick={() => show(true)}>
        <MessageCircleQuestion />
        {tr('Ask both drafts')}
      </Button>
      {open && <Question rows={rows} lang={lang} close={() => show(false)} />}
    </>
  )
}
function Question({
  rows,
  lang,
  close,
}: {
  rows: Pair[]
  lang: Lang
  close: () => void
}) {
  const [text, type] = useState(''),
    [busy, wait] = useState(false),
    [recording, lock] = useState(false),
    [error, fail] = useState(''),
    [reply, set] = useState<{ answer: string; references: number[] }>()
  const speech = useSpeech(lang, true)
  const ctrl = useRef<AbortController | null>(null)
  useEffect(() => () => ctrl.current?.abort(), [])
  const passages = rows.flatMap((r) =>
    [r.before, r.after].flatMap((p, i) =>
      p
        ? [{ quote: p.quote, page: p.page, draft: i ? 'Revised' : 'Original' }]
        : [],
    ),
  )
  function change(q: string) {
    type(q)
    set(undefined)
    fail('')
    speech.stop()
  }
  async function send() {
    if (!text.trim() || busy || recording) return
    change(text)
    wait(true)
    const signal = (ctrl.current = new AbortController()).signal
    try {
      const result = await request(
        'ask-drafts',
        { passages, query: text.trim(), lang },
        signal,
      )
      if (!signal.aborted) set(result)
    } catch (e) {
      if (!signal.aborted) fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <Modal title={tr('Ask both drafts')} close={close}>
      <p className="note">
        {tr('Ask about the extracted passages in ')}
        {languages[lang]}
        {tr(
          ' or English. Sarvam receives your question and the excerpts. Check the sources below each answer.',
        )}
      </p>
      <div className="line wrap">
        {[
          'What changed about payments?',
          'When does a late fee apply?',
          'What about receipts?',
        ].map((s) => (
          <button
            className="pill"
            key={s}
            disabled={busy || recording}
            onClick={() => change(tr(s))}
          >
            {tr(s)}
          </button>
        ))}
      </div>
      <textarea
        aria-label={tr('Question about both drafts')}
        maxLength={1000}
        rows={2}
        value={text}
        placeholder={tr('Type or record a question…')}
        onChange={(e) => change(e.target.value)}
        disabled={busy || recording}
      />
      <div className="line wrap">
        <Recorder
          lang={lang}
          asking
          disabled={busy}
          lock={lock}
          onStart={speech.stop}
          onText={change}
        />
        {!recording && (
          <Button disabled={!text.trim() || busy} onClick={send}>
            {tr('Ask question ')}
            <ArrowRight />
          </Button>
        )}
      </div>
      {busy && <Busy label={tr('Checking both drafts')} />}
      {reply && (
        <>
          <div className="captions">
            <p lang={lang}>{reply.answer}</p>
            <Button kind="ghost" onClick={() => speech.say(reply.answer)}>
              {speech.icon('Listen')}
              {tr('Listen to answer')}
            </Button>
          </div>
          {reply.references.map((id) => (
            <div key={id} className="legal">
              <b>
                {tr(passages[id].draft)}
                {tr(' · Page ')}
                {passages[id].page}
              </b>
              {passages[id].quote}
            </div>
          ))}
        </>
      )}
      {(error || speech.error) && (
        <p role="alert" className="error">
          {tr(error || speech.error)}
        </p>
      )}
    </Modal>
  )
}
