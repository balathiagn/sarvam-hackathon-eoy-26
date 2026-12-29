import { tr } from './translate'
import { useState, useEffect, useRef } from 'react'
import { Download, SkipBack, SkipForward, Volume2, Check } from 'lucide-react'
import { languages, request, type Lang } from './model'
import { Modal, Button, Busy } from './ui'
export type Track = {
  title: string
  text: string
  clip?: string
  quote?: string
  english?: string
  lawyer?: string
}
export function Player({
  tracks,
  lang,
  start = 0,
  close,
}: {
  tracks: Track[]
  lang: Lang
  start?: number
  close: () => void
}) {
  const [index, select] = useState(start),
    [speed, pace] = useState(1),
    [error, fail] = useState(''),
    [src, setSrc] = useState(''),
    [retry, reload] = useState(0),
    [done, finish] = useState(false)
  const player = useRef<HTMLAudioElement>(null)
  const track = tracks[index]
  const cache = useRef(new Map<string, string>())
  useEffect(() => {
    window.dispatchEvent(new Event('stop-lesson'))
    return () => cache.current.forEach((url) => URL.revokeObjectURL(url))
  }, [])
  useEffect(() => {
    const ctrl = new AbortController()
    fail('')
    finish(false)
    const cached = track.clip || cache.current.get(track.text)
    setSrc(cached || '')
    if (!cached)
      request<Blob>(
        'speak',
        { text: track.text.replaceAll(' → ', '. '), lang },
        ctrl.signal,
      )
        .then((blob) => {
          if (ctrl.signal.aborted) return
          const url = URL.createObjectURL(blob)
          cache.current.set(track.text, url)
          setSrc(url)
        })
        .catch((e) => {
          if (!ctrl.signal.aborted) fail(e.message)
        })
    return () => ctrl.abort()
  }, [track.clip, track.text, lang, retry, index])
  const go = (i: number) => {
    player.current?.pause()
    setSrc('')
    select(i)
    reload((x) => x + 1)
  }
  return (
    <Modal title={tr('Audio guide')} close={close}>
      <div className="split">
        <span className="eyebrow">
          {languages[lang]} · {index + 1} / {tracks.length}
        </span>
        <small>
          {track.clip ? tr('Recorded Sarvam voice') : tr('Live Sarvam voice')}
        </small>
      </div>
      <div className="tracklist">
        {tracks.map((t, i) => (
          <button
            key={i}
            aria-label={tr('Play ') + t.title}
            title={tr(t.title)}
            aria-current={index === i}
            onClick={() => go(i)}
          />
        ))}
      </div>
      <div className="captions">
        <h3 className="line">
          <Volume2 />
          {tr(track.title)}
        </h3>
        <p lang={lang}>{track.text}</p>
        {lang !== 'en' && track.english && (
          <p className="parallel" lang="en">
            {track.english}
          </p>
        )}
      </div>
      {error ? (
        <div role="alert">
          <p className="error">{tr(error)}</p>
          <Button onClick={() => go(index)}>{tr('Retry audio')}</Button>
        </div>
      ) : src ? (
        <audio
          key={src}
          ref={player}
          controls
          autoPlay
          src={src}
          onLoadedMetadata={(e) => (e.currentTarget.playbackRate = speed)}
          onPlay={() => finish(false)}
          onEnded={() =>
            index + 1 < tracks.length ? go(index + 1) : finish(true)
          }
          onError={() => fail('Could not play this clip. Try again.')}
        />
      ) : (
        <Busy label={tr('Preparing your audio')} />
      )}
      <div className="split wrap">
        <Button
          aria-label={tr('Previous track')}
          disabled={!index}
          onClick={() => go(index - 1)}
        >
          <SkipBack />
        </Button>
        <div className="line">
          {[0.8, 1, 1.2].map((s) => (
            <button
              className="pill"
              aria-pressed={speed === s}
              key={s}
              onClick={() => {
                pace(s)
                if (player.current) player.current.playbackRate = s
              }}
            >
              {s}×
            </button>
          ))}
        </div>
        <Button
          aria-label={tr('Next track')}
          disabled={index === tracks.length - 1}
          onClick={() => go(index + 1)}
        >
          <SkipForward />
        </Button>
      </div>
      {done && (
        <Button onClick={() => go(0)}>
          <Check />
          {tr('Finished · Replay all')}
        </Button>
      )}
      {track.quote && (
        <details>
          <summary>{tr('Read source passage')}</summary>
          <p>{track.quote}</p>
        </details>
      )}
      {track.lawyer && (
        <details>
          <summary>{tr('Question for your lawyer')}</summary>
          <p>{track.lawyer}</p>
        </details>
      )}
      {src && (
        <a
          className="line note"
          href={src}
          download={
            'Samjhauta-' +
            lang +
            '-' +
            (index + 1) +
            (track.clip ? '.mp3' : '.wav')
          }
        >
          <Download />
          {tr('Save this clip')}
        </a>
      )}
    </Modal>
  )
}
