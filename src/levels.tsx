import { tr } from './translate'
import { useEffect, useRef, useState } from 'react'
import { type Speaker } from './voice'
import { request, type Lang, type Clause } from './model'
import { Button, Busy } from './ui'
const levels = {
  simple: 'Very simple',
  standard: 'Standard',
  detailed: 'Detailed',
  example: 'Example',
}
export function Levels({
  live,
  c,
  lang,
  audio,
  locked,
}: {
  live: boolean
  c: Clause
  lang: Lang
  audio: Speaker
  locked: boolean
}) {
  const [level, select] = useState('standard'),
    [pending, wait] = useState(false),
    [error, fail] = useState('')
  const cache = useRef(
    new Map([['standard', { explanation: c.plain, proof: c.quote }]]),
  )
  const ctrl = useRef<AbortController | null>(null)
  useEffect(() => () => ctrl.current?.abort(), [])
  async function change(key: string) {
    ctrl.current?.abort()
    audio.stop()
    select(key)
    fail('')
    const signal = (ctrl.current = new AbortController()).signal
    wait(true)
    try {
      let data = cache.current.get(key)
      if (!data) {
        const result = await request<{ explanation: string; proof: string }>(
          'explain',
          { level: key, quote: c.quote, lang },
          signal,
        )
        if (signal.aborted) return
        data = result
        cache.current.set(key, data)
      }
      audio.say(data.explanation, 'Level ' + key)
    } catch (e) {
      if (!signal.aborted) fail((e as Error).message)
    } finally {
      if (!signal.aborted) wait(false)
    }
  }
  const selected = cache.current.get(level)
  return (
    <div className="levels">
      {live && (
        <div className="line wrap">
          {Object.entries(levels).map(([id, label]) => (
            <button
              disabled={locked}
              className="pill"
              aria-pressed={id === level}
              key={id}
              onClick={() => change(id)}
            >
              {tr(label)}
            </button>
          ))}
        </div>
      )}
      {pending ? (
        <Busy label={tr('Preparing explanation')} />
      ) : (
        selected && (
          <>
            <p lang={lang}>{selected.explanation}</p>
            {lang !== 'en' && <p>{c.english}</p>}
            {level !== 'standard' && (
              <details>
                <summary>{tr('Source wording')}</summary>
                <blockquote translate="no">{selected.proof}</blockquote>
              </details>
            )}
          </>
        )
      )}
      {error && (
        <p role="alert" className="error">
          {tr(error)}
        </p>
      )}
    </div>
  )
}
