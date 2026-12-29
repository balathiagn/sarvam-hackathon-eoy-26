import { tr } from './translate'
import { useState } from 'react'
import { ArrowRight, RotateCcw, Check, CircleHelp } from 'lucide-react'
import { Modal, Button } from './ui'
import { pack, local, type Pair, type Lang } from './model'
export function Quiz({
  rows,
  lang,
  close,
}: {
  rows: Pair[]
  lang: Lang
  close: () => void
}) {
  const [queue, start] = useState([0, 1, 2, 3]),
    [index, next] = useState(0),
    [picked, pick] = useState<number>(),
    [missed, mark] = useState<number[]>([])
  const t = pack(lang)
  const questions = [
    t?.quiz0 ||
      local(
        lang,
        'How much is each monthly payment in the revised draft?',
        'புதிய வரைவில் மாதம் எவ்வளவு கிடைக்கும்?',
        'नए मसौदे में हर महीने कितने रुपये मिलेंगे?',
      ),
    t?.quiz1 ||
      local(
        lang,
        'On which day of each month is the revised payment due?',
        'புதிய வரைவின்படி ஒவ்வொரு மாதமும் எந்தத் தேதியில் பணம் தர வேண்டும்?',
        'नए मसौदे में हर महीने किस तारीख को भुगतान होना है?',
      ),
    t?.quiz2 ||
      local(
        lang,
        'Which draft requires a receipt after each payment?',
        'ஒவ்வொரு தவணைக்கும் ரசீது தர வேண்டும் என்று எந்த வரைவில் உள்ளது?',
        'हर भुगतान की रसीद देने की शर्त किस मसौदे में है?',
      ),
    t?.quiz3 ||
      local(
        lang,
        'What one-time fee does the employer owe for a payment eight days late?',
        'எட்டு நாட்கள் தாமதமான ஒரு தவணைக்கான கூடுதல் கட்டணம் எவ்வளவு?',
        'आठ दिन देर होने पर नियोक्ता को एक किस्त के लिए कितना अतिरिक्त देना होगा?',
      ),
  ]
  const options = [
    ['₹12,000', '₹10,000', '₹80,000'],
    ['5', '7', '10'],
    [
      t?.first ||
        local(lang, 'Original only', 'முதல் வரைவில் மட்டும்', 'केवल पहले में'),
      t?.second ||
        local(lang, 'Revised only', 'புதிய வரைவில் மட்டும்', 'केवल नए में'),
      t?.both || local(lang, 'Both drafts', 'இரண்டிலும்', 'दोनों में'),
    ],
    ['₹0', '₹500', '₹4,000'],
  ]
  const id = queue[index],
    row = rows[id],
    answer = [1, 2, 0, 1][id]
  return (
    <Modal title={tr('Check your understanding')} close={close}>
      {row ? (
        <>
          <div className="split">
            <span className="eyebrow">
              {tr(row.after?.title || row.before?.title || '')}
            </span>
            <small>
              {index + 1} / {queue.length}
            </small>
          </div>
          <progress value={index + 1} max={queue.length} />
          <h3 lang={lang}>{questions[id]}</h3>
          <div className="choices">
            {options[id].map((s, i) => (
              <button
                key={i}
                lang={lang}
                className={
                  picked == null
                    ? ''
                    : i === answer
                      ? 'right'
                      : picked === i
                        ? 'wrong'
                        : ''
                }
                disabled={picked != null}
                onClick={() => {
                  pick(i)
                  if (i !== answer) mark([...missed, id])
                }}
              >
                {s}
                {picked != null &&
                  (i === answer ? (
                    <Check />
                  ) : picked === i ? (
                    <CircleHelp />
                  ) : null)}
              </button>
            ))}
          </div>
          {picked != null && (
            <>
              <div role="status" className="captions">
                <b>
                  {picked === answer
                    ? tr('Matches the draft')
                    : tr('Look again at the wording')}
                </b>
                <p lang={lang}>{row.summary}</p>
              </div>
              <audio src={row.clip} controls preload="metadata" />
              <details>
                <summary>{tr('See the source · page 1')}</summary>
                <p>{row.after?.quote || row.before?.quote}</p>
              </details>
              <Button
                kind="solid"
                onClick={() => {
                  pick(undefined)
                  next(index + 1)
                }}
              >
                {index === queue.length - 1
                  ? tr('Finish')
                  : tr('Next question')}{' '}
                <ArrowRight />
              </Button>
            </>
          )}
        </>
      ) : (
        <>
          <h3>
            {missed.length
              ? tr('Worth another look')
              : tr('All four changes reviewed')}
          </h3>
          {missed.map((i) => (
            <div key={i} className="legal">
              <strong>{rows[i].after?.title || rows[i].before?.title}</strong>
              <p>{rows[i].after?.lawyer || rows[i].before?.lawyer}</p>
            </div>
          ))}
          <p>
            {tr(
              'Use this exercise to prepare your questions. It cannot establish consent or tell you whether to sign.',
            )}
          </p>
          <Button
            kind="solid"
            onClick={() => {
              start(missed.length ? missed : [0, 1, 2, 3])
              mark([])
              next(0)
            }}
          >
            <RotateCcw />
            {missed.length ? tr('Retry missed questions') : tr('Try again')}
          </Button>
          <Button onClick={close}>{tr('Back to comparison')}</Button>
        </>
      )}
    </Modal>
  )
}
