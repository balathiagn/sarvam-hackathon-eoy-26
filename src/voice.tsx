import { tr } from './translate'
import { useEffect, useState, useRef } from 'react'
import { CircleStop, Mic, X, Volume2, Pause, LoaderCircle } from 'lucide-react'
import { request, audioForm, type Lang } from './model'
import { Button } from './ui'

export function useSpeech(lang: Lang, live: boolean) {
  const [speed, setSpeed] = useState(1),
    [speaking, set] = useState(''),
    [error, setError] = useState('')
  const current = useRef<HTMLAudioElement | null>(null),
    turn = useRef(0)
  const cache = useRef(new Map<string, string>())
  const rate = useRef(speed)
  function stop() {
    turn.current++
    current.current?.pause()
    current.current = null
    window.speechSynthesis?.cancel()
    set('')
  }
  useEffect(
    () => () => {
      stop()
      cache.current.forEach((s) => URL.revokeObjectURL(s))
      cache.current.clear()
    },
    [lang],
  )
  useEffect(() => {
    window.addEventListener('stop-lesson', stop)
    return () => window.removeEventListener('stop-lesson', stop)
  }, [])
  function slow() {
    const next = speed === 1 ? 0.78 : 1
    rate.current = next
    setSpeed(next)
    if (current.current) current.current.playbackRate = next
  }
  async function say(text: string, name = 'Listen', fixed?: string) {
    stop()
    setError('')
    if (speaking === name) return
    const id = turn.current
    set(name)
    const done = () => {
      if (turn.current === id) set('')
    }
    try {
      if (!live && !fixed) {
        const voice = window.speechSynthesis
          ?.getVoices()
          .find((v) => v.localService && v.lang.startsWith(lang))
        if (!voice)
          throw Error(
            'No local voice for this language. Add a Sarvam key for live speech.',
          )
        const u = new SpeechSynthesisUtterance(text)
        u.lang = lang + '-IN'
        u.rate = speed
        u.voice = voice
        u.onend = done
        u.onerror = done
        window.speechSynthesis.speak(u)
        return
      }
      let src = fixed || cache.current.get(lang + text)
      if (!src) {
        const blob = await request<Blob>('speak', { text, lang })
        if (id !== turn.current) return
        src = URL.createObjectURL(blob)
        cache.current.set(lang + text, src)
      }
      const a = new Audio(src)
      current.current = a
      a.playbackRate = rate.current
      a.onended = done
      a.onerror = () => {
        if (id === turn.current) {
          done()
          setError('Playback failed. Select Listen to try again.')
        }
      }
      await a.play()
    } catch (e) {
      if (id === turn.current) {
        done()
        setError(
          e instanceof Error ? e.message : 'Could not play audio. Try again.',
        )
      }
    }
  }
  const icon = (name: string) => (speaking === name ? <Pause /> : <Volume2 />)
  return { speaking, error, speed, slow, say, stop, icon }
}
export type Speaker = ReturnType<typeof useSpeech>

export function Recorder({
  lang,
  onText,
  onStart,
  lock,
  disabled,
  asking,
}: {
  lang: Lang
  onText: (text: string) => void
  onStart: () => void
  lock: (value: boolean) => void
  disabled: boolean
  asking: boolean
}) {
  const [phase, setPhase] = useState<
    'idle' | 'waiting' | 'recording' | 'sending'
  >('idle')
  const [seconds, setSeconds] = useState(0),
    [error, setError] = useState('')
  const [pending, keep] = useState<Blob>()
  const canvas = useRef<HTMLCanvasElement>(null)
  const active = useRef<MediaRecorder | null>(null),
    frame = useRef(0),
    clock = useRef(0),
    context = useRef<AudioContext | null>(null),
    token = useRef(0)
  const cancel = useRef<AbortController | null>(null)
  function release() {
    window.clearInterval(clock.current)
    cancelAnimationFrame(frame.current)
    active.current?.stream.getTracks().forEach((t) => t.stop())
    active.current = null
    context.current?.close().catch(() => {})
    context.current = null
  }
  function releaseRecording() {
    token.current++
    cancel.current?.abort()
    release()
  }
  function reset() {
    releaseRecording()
    keep(undefined)
    setError('')
    setPhase('idle')
    lock(false)
  }
  useEffect(() => {
    const close = () => reset()
    window.addEventListener('pagehide', close)
    return () => {
      window.removeEventListener('pagehide', close)
      releaseRecording()
    }
  }, [])
  function graph(stream: MediaStream) {
    try {
      const ctx = (context.current = new AudioContext())
      const a = ctx.createAnalyser()
      a.fftSize = 512
      ctx.createMediaStreamSource(stream).connect(a)
      const buf = new Uint8Array(a.fftSize)
      function draw() {
        const node = canvas.current,
          pen = node?.getContext('2d')
        if (pen && node) {
          a.getByteTimeDomainData(buf)
          pen.clearRect(0, 0, node.width, node.height)
          pen.fillStyle = '#ea9662'
          for (let i = 0; i < 40; i++) {
            const v = Math.max(2, Math.abs(buf[i * 10] - 128) * 1.5)
            pen.fillRect(i * 6, 32 - v / 2, 4, v)
          }
        }
        frame.current = requestAnimationFrame(draw)
      }
      draw()
    } catch {
      /* audio capture can continue without the visualiser */
    }
  }
  async function send(blob: Blob) {
    onStart()
    const id = ++token.current
    lock(true)
    setPhase('sending')
    setError('')
    cancel.current = new AbortController()
    try {
      const { text } = await request(
        'transcribe',
        audioForm(blob, lang),
        cancel.current.signal,
      )
      if (id !== token.current) return
      reset()
      onText(text)
    } catch (err) {
      if (id !== token.current) return
      reset()
      if (blob.size) keep(blob)
      setError((err as Error).message)
    }
  }
  async function start() {
    onStart()
    keep(undefined)
    lock(true)
    setError('')
    setPhase('waiting')
    setSeconds(0)
    const id = ++token.current
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (id !== token.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const rec = (active.current = new MediaRecorder(stream))
      const chunks: Blob[] = []
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      rec.onerror = () => {
        if (id === token.current) {
          reset()
          setError('Recording interrupted. Try again.')
        }
      }
      rec.onstop = () => {
        if (token.current !== id) return
        release()
        void send(new Blob(chunks, { type: rec.mimeType || chunks[0]?.type }))
      }
      rec.start()
      graph(stream)
      setPhase('recording')
      const start = Date.now()
      clock.current = window.setInterval(() => {
        const n = Math.floor((Date.now() - start) / 1000)
        setSeconds(n)
        if (n >= 25 && rec.state === 'recording') rec.stop()
      }, 200)
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop())
      if (id === token.current) {
        reset()
        setError(
          (e as Error).name === 'NotAllowedError'
            ? 'Microphone blocked. Allow it in site settings or type your answer.'
            : 'Microphone unavailable. Try Chrome on localhost or type your answer.',
        )
      }
    }
  }
  return (
    <>
      {phase === 'idle' ? (
        <Button kind="solid" disabled={disabled} onClick={start}>
          <Mic />
          {asking ? tr('Record question') : tr('Record answer')}
        </Button>
      ) : (
        <div className="recording">
          <div className="line">
            {phase === 'recording' ? (
              <>
                <Button
                  kind="danger"
                  onClick={() => {
                    if (active.current?.state === 'recording')
                      active.current.stop()
                  }}
                >
                  <CircleStop />
                  {tr('Stop')}
                </Button>
                <canvas width="240" height="64" ref={canvas} />
                <b>0:{String(seconds).padStart(2, '0')}</b>
              </>
            ) : (
              <>
                <LoaderCircle className="animate-spin" />
                {phase === 'waiting'
                  ? tr('Allow microphone…')
                  : tr('Transcribing…')}
              </>
            )}
            <Button
              kind="ghost"
              aria-label={tr('Cancel recording')}
              className="icon"
              onClick={reset}
            >
              <X />
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {tr(error)}
        </p>
      )}
      {pending && phase === 'idle' && (
        <div className="line wrap">
          <small>
            {tr(
              'Recording held in this tab until you retry, leave this clause or discard it.',
            )}
          </small>
          <Button onClick={() => send(pending)}>{tr('Retry upload')}</Button>
          <Button kind="ghost" onClick={reset}>
            {tr('Discard recording')}
          </Button>
        </div>
      )}
    </>
  )
}
