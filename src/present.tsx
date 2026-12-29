import { createPortal } from 'react-dom'
import { useState, useEffect, useRef } from 'react'
import {
  Presentation,
  ArrowLeft,
  ArrowRight,
  X,
  Maximize,
  Minimize,
  Scale,
  Check,
  RotateCcw,
  Languages,
} from 'lucide-react'
import { Button, Logo } from './ui'
import { Impact } from './brief'
import { languages, type Lang } from './model'
import { exampleChanges } from './insights'
import { tr } from './translate'
import sample from './changes.json'
import clip from '../submission/Samjhauta.mp4?url'
import './present.css'

export function Present({
  lang,
  review,
  compare,
}: {
  lang: Lang
  review: () => void
  compare: () => void
}) {
  const [open, show] = useState(false)
  return (
    <>
      <button className="present-link line" onClick={() => show(true)}>
        <Presentation />
        {tr('Presentation mode')}
      </button>
      {open &&
        createPortal(
          <Story
            lang={lang}
            close={() => show(false)}
            review={() => {
              show(false)
              review()
            }}
            compare={() => {
              show(false)
              compare()
            }}
          />,
          document.body,
        )}
    </>
  )
}
function Story({
  lang,
  close,
  review,
  compare,
}: {
  lang: Lang
  close: () => void
  review: () => void
  compare: () => void
}) {
  const [step, go] = useState(0),
    [language, select] = useState(lang),
    [track, pick] = useState(0),
    [attempt, answer] = useState<number>(),
    [full, setFull] = useState(!!document.fullscreenElement),
    [error, fail] = useState(false)
  const modal = useRef<HTMLDialogElement>(null)
  const titles = [
    'What does ₹60,000 mean?',
    'Hear the misunderstanding',
    'More money, smaller payments?',
    'Four changes in eleven languages',
    'Test your understanding',
    'Take the next question to a lawyer',
  ]
  const rows = exampleChanges(language)
  useEffect(() => {
    const el = modal.current!
    const initial = !!document.fullscreenElement
    el.showModal()
    const sync = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', sync)
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = old
      document.removeEventListener('fullscreenchange', sync)
      if (!initial && document.fullscreenElement)
        void document.exitFullscreen().catch(() => {})
    }
  }, [])
  useEffect(() => {
    modal.current?.querySelector('.stage')?.scrollTo(0, 0)
  }, [step])
  function jump(i: number) {
    go(Math.max(0, Math.min(titles.length - 1, i)))
  }
  return (
    <dialog
      className="present"
      ref={modal}
      aria-label={tr('Presentation mode')}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onKeyDown={(e) => {
        if (
          ['INPUT', 'SELECT', 'VIDEO', 'AUDIO', 'TEXTAREA'].includes(
            (e.target as HTMLElement).tagName,
          )
        )
          return
        if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault()
          jump(step + (e.key === 'ArrowLeft' ? -1 : 1))
        }
      }}
    >
      <div className="split deck-bar">
        <Logo />
        <div className="line">
          {document.fullscreenEnabled && (
            <Button
              kind="ghost"
              className="icon"
              aria-label={full ? tr('Exit full screen') : tr('Full screen')}
              onClick={() => {
                void (
                  full
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen()
                ).catch(() => fail(true))
              }}
            >
              {full ? <Minimize /> : <Maximize />}
            </Button>
          )}
          <Button
            kind="ghost"
            className="icon"
            aria-label={tr('Close')}
            onClick={close}
          >
            <X />
          </Button>
        </div>
      </div>
      <div className="stage">
        <section key={step}>
          <div className="eyebrow">
            {step < 2
              ? tr('Case one · Fictional wage settlement')
              : tr('Case two · Proposed revision')}
          </div>
          <h1>{tr(titles[step])}</h1>
          {error && (
            <p className="note">
              {tr('Full screen is unavailable. Continue in this window.')}
            </p>
          )}
          {step === 0 && (
            <>
              <p className="lead" lang="en">
                “The employer shall pay ₹60,000 in six equal monthly instalments
                towards full and final settlement of the specified wage claims.”
              </p>
              <div className="two-outcomes">
                <div>
                  <small>{tr('Worker expects')}</small>
                  <strong>₹60,000</strong>
                  {tr('per month')}
                </div>
                <div>
                  <small>{tr('Draft states')}</small>
                  <strong>₹10,000</strong>
                  {tr('per month')}
                </div>
              </div>
              <p>
                {tr(
                  'Ask the worker to explain the payment in their own words.',
                )}
              </p>
            </>
          )}
          {step === 1 && (
            <>
              <video autoPlay controls playsInline src={clip} />
              <small>{tr('Recorded Sarvam demo · Synthetic reply')}</small>
            </>
          )}
          {step === 2 && (
            <>
              <p>
                {tr(
                  'Move from month 6 to month 8 to see when the revised draft catches up.',
                )}
              </p>
              <Impact rows={rows} />
            </>
          )}
          {step === 3 && (
            <>
              <div className="split wrap">
                <div className="line wrap">
                  {sample.slice(0, 4).map((s, i) => (
                    <button
                      key={i}
                      className="pill"
                      aria-pressed={i === track}
                      onClick={() => pick(i)}
                    >
                      {tr(s.title)}
                    </button>
                  ))}
                </div>
                <label className="line">
                  <Languages />
                  <select
                    className="pick"
                    aria-label={tr('Voice language')}
                    value={language}
                    onChange={(e) => select(e.target.value as Lang)}
                  >
                    {Object.entries(languages).map(([id, t]) => (
                      <option value={id} key={id}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="narrate">
                <p lang={language}>{rows[track].summary}</p>
                {language !== 'en' && <p lang="en">{sample[track].en}</p>}
              </div>
              <audio
                key={language + track}
                controls
                autoPlay
                src={rows[track].clip}
              />
              <small>{tr('Prepared example · Recorded Sarvam voice')}</small>
            </>
          )}
          {step === 4 && (
            <>
              <p className="lead">
                {tr(
                  'An instalment is eight days late. How much extra does the employer owe for that instalment?',
                )}
              </p>
              <div className="answers">
                {['₹0', '₹500', '₹4,000'].map((v, i) => (
                  <button
                    key={v}
                    aria-pressed={attempt === i}
                    onClick={() => answer(i)}
                  >
                    {v}
                  </button>
                ))}
              </div>
              {attempt != null && (
                <div className="captions" role="status">
                  <b className="line">
                    {attempt === 1 ? <Check /> : <RotateCcw />}
                    {tr(
                      attempt === 1
                        ? 'Matches the draft'
                        : 'Look again at the wording',
                    )}
                  </b>
                  <p lang="en">{sample[3].after}</p>
                  <p lang={language}>{rows[3].summary}</p>
                </div>
              )}
            </>
          )}
          {step === 5 && (
            <>
              <div className="narrate">
                <Scale />
                <p>
                  {tr(
                    'Without a receipt, what record could show whether each payment arrived?',
                  )}
                </p>
              </div>
              <p>
                {tr(
                  'Samjhauta helps you prepare for a legal discussion. It cannot certify consent or advise you to sign.',
                )}
              </p>
              <div className="line wrap">
                <Button kind="solid" onClick={review}>
                  {tr('Start a voice review')}
                  <ArrowRight />
                </Button>
                <Button onClick={compare}>{tr('Explore changes')}</Button>
              </div>
            </>
          )}
        </section>
      </div>
      <div className="split deck-bar">
        <Button
          disabled={step === 0}
          onClick={() => jump(step - 1)}
          aria-label={tr('Previous slide')}
        >
          <ArrowLeft />
        </Button>
        <div className="line deck-index">
          {titles.map((title, i) => (
            <button
              key={title}
              aria-label={tr(title)}
              title={tr(title)}
              aria-current={step === i}
              onClick={() => jump(i)}
            />
          ))}
          <small>
            {step + 1} / {titles.length}
          </small>
        </div>
        <Button
          kind="solid"
          onClick={() => {
            if (step === 5) {
              answer(undefined)
              go(0)
            } else jump(step + 1)
          }}
        >
          {step === 5 ? (
            <>
              <RotateCcw />
              {tr('Replay')}
            </>
          ) : (
            <>
              {tr('Next')} <ArrowRight />
            </>
          )}
        </Button>
      </div>
    </dialog>
  )
}
