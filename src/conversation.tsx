import { tr } from './translate'
import { useEffect, useRef, useState } from 'react'
import { AudioLines, Mic, Square, SkipForward, RotateCcw } from 'lucide-react'
import { Button, Modal } from './ui'
import {
  request,
  audioForm,
  type Review,
  type Attempt,
  type Chat,
  local,
  pack,
} from './model'
import type { ReviewProps } from './tools'

type Session = { close: () => void; act: (name: string) => void }
export function HandsFree(props: ReviewProps) {
  const [open, show] = useState(false)
  return (
    <>
      <Button
        onClick={() => {
          window.dispatchEvent(new Event('stop-lesson'))
          show(true)
        }}
      >
        <AudioLines />
        {tr('Hands-free')}
      </Button>
      {open && (
        <Modal title={tr('Hands-free review')} close={() => show(false)}>
          <Conversation {...props} />
        </Modal>
      )}
    </>
  )
}

function Conversation({ r, live, update }: ReviewProps) {
  const [phase, status] = useState(''),
    [error, fail] = useState(''),
    [last, heard] = useState(''),
    [caption, say] = useState('')
  const session = useRef<Session | null>(null)
  const commands =
    pack(r.lang)?.commands ||
    local(
      r.lang,
      'Next · Previous · Repeat · Explain',
      'அடுத்து · முந்தையது · மீண்டும் · விளக்கு',
      'अगला · पिछला · दोहराएँ · समझाओ',
    )
  const end = () => {
    session.current?.close()
    session.current = null
    status('')
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) end()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', end)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', end)
      session.current?.close()
    }
  }, [])
  async function begin() {
    if (session.current) return
    status('Starting microphone')
    fail('')
    heard('')
    const ctrl = new AbortController(),
      { signal } = ctrl
    let stream: MediaStream | undefined,
      ctx: AudioContext | undefined,
      timer = 0,
      rec: MediaRecorder | undefined,
      player: HTMLAudioElement | undefined,
      url = '',
      serial = 0,
      working = false
    let current: Review = r,
      follow = ''
    const active = () => current.clauses[current.index]
    function quiet() {
      serial++
      player?.pause()
      player = undefined
      if (url) URL.revokeObjectURL(url)
      url = ''
    }
    function clean() {
      ctrl.abort()
      quiet()
      clearInterval(timer)
      if (rec?.state === 'recording') rec.stop()
      stream?.getTracks().forEach((t) => t.stop())
      ctx?.close().catch(() => {})
    }
    const failed = (e: unknown) => {
      if (!signal.aborted) {
        end()
        fail(
          e instanceof Error ? e.message : 'Microphone unavailable. Try again.',
        )
      }
    }
    async function speak(text: string) {
      quiet()
      say(text)
      status('Preparing voice')
      const turn = serial
      try {
        const blob = await request<Blob>(
          'speak',
          { text, lang: r.lang },
          signal,
        )
        if (turn !== serial || signal.aborted) return
        url = URL.createObjectURL(blob)
        player = new Audio(url)
        player.onended = () => {
          if (turn === serial) status('Listening')
        }
        player.onerror = () => {
          if (turn === serial)
            failed(Error('Audio playback failed. Try again.'))
        }
        status('Speaking · interrupt any time')
        await player.play()
      } catch (e) {
        if (turn === serial) failed(e)
      }
    }
    function save(patch: Partial<(typeof r.clauses)[number]>) {
      current = {
        ...current,
        clauses: current.clauses.map((item, i) =>
          i === current.index ? { ...item, ...patch } : item,
        ),
      }
      update(current)
    }
    async function act(action: string, answer = '') {
      if (signal.aborted) return
      if (action === 'stop') {
        end()
        return
      }
      if (action === 'next' || action === 'previous') {
        const index = Math.max(current.index + (action === 'next' ? 1 : -1), 0)
        if (index >= current.clauses.length) {
          end()
          say('End of draft')
          return
        }
        current = { ...current, index }
        update(current)
        follow = ''
      }
      const c = active()
      const question = follow || c.question
      const item = {
        title: c.title,
        quote: c.quote,
        plain: c.plain,
        question,
        askEnglish: follow || c.askEnglish,
      }
      const lang = r.lang
      if (['simple', 'detailed', 'example'].includes(action)) {
        const data = await request(
          'explain',
          { lang, quote: c.quote, level: action },
          signal,
        )
        if (!signal.aborted) void speak(data.explanation + ' ' + question)
      } else if (action === 'question') {
        const data = await request<Chat>(
          'ask',
          { lang, item, query: answer, conversation: c.chat || [] },
          signal,
        )
        if (signal.aborted) return
        save({ chat: [...(c.chat || []), { ...data, query: answer }] })
        void speak(data.answer + ' ' + question)
      } else if (action === 'answer') {
        const a = await request<Attempt>(
          'answer',
          { lang, item, answer, history: c.attempts || [] },
          signal,
        )
        if (signal.aborted) return
        save({ attempts: [...(c.attempts || []), { ...a, answer, question }] })
        follow = a.state === 'consistent' ? '' : a.follow || c.question
        if (!follow && current.index + 1 < current.clauses.length) {
          current = { ...current, index: current.index + 1 }
          update(current)
          void speak(a.feedback + ' ' + active().question)
        } else void speak(a.feedback + ' ' + follow)
      } else
        void speak(action === 'explain' ? c.plain + ' ' + question : question)
    }
    async function receive(blob: Blob) {
      try {
        status('Transcribing')
        const { text } = await request(
          'transcribe',
          audioForm(blob, r.lang),
          signal,
        )
        if (signal.aborted) return
        heard(text)
        status('Checking your words')
        const cmd = text
          .trim()
          .toLowerCase()
          .replace(/[.!?।]+$/, '')
        const pos = commands.toLowerCase().split(' · ').indexOf(cmd)
        const action =
          ['next', 'previous', 'repeat', 'explain'][pos] ||
          ([
            'stop',
            'நிறுத்து',
            'रुको',
            'next',
            'repeat',
            'explain',
            'previous',
          ].includes(cmd)
            ? ['நிறுத்து', 'रुको'].includes(cmd)
              ? 'stop'
              : cmd
            : (await request('intent', { text }, signal)).action)
        await act(action, text)
      } catch (e) {
        failed(e)
      } finally {
        working = false
        if (!signal.aborted) listen()
      }
    }
    let started = 0,
      lastVoice = 0,
      holding = 0,
      idle = Date.now()
    function listen() {
      if (!stream || signal.aborted) return
      const capture = (rec = new MediaRecorder(stream))
      const chunks: Blob[] = []
      capture.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      capture.onerror = () => failed(Error('Recording interrupted.'))
      capture.onstop = () => {
        if (signal.aborted) return
        if (lastVoice && chunks.length)
          void receive(new Blob(chunks, { type: capture.mimeType }))
        else {
          working = false
          listen()
        }
      }
      started = Date.now()
      lastVoice = holding = 0
      capture.start()
    }
    session.current = {
      close: clean,
      act: (name) => {
        if (!working) void act(name).catch(failed)
      },
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      if (signal.aborted) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      ctx = new AudioContext()
      await ctx.resume()
      if (signal.aborted) return
      const node = ctx.createAnalyser()
      node.fftSize = 2048
      ctx.createMediaStreamSource(stream).connect(node)
      const samples = new Float32Array(node.fftSize)
      listen()
      void speak(active().question)
      timer = window.setInterval(() => {
        if (working || rec?.state !== 'recording') return
        const now = Date.now()
        if (now - idle > 90000) {
          end()
          return
        }
        node.getFloatTimeDomainData(samples)
        let energy = 0
        for (const x of samples) energy += x * x
        if (
          Math.sqrt(energy / samples.length) >
          (player && !player.paused ? 0.052 : 0.018)
        ) {
          holding++
          if (holding >= 3) {
            if (!lastVoice) {
              quiet()
              status('Hearing you')
            }
            lastVoice = idle = now
          }
        } else holding = 0
        if (
          (lastVoice && now - lastVoice > 1150) ||
          now - started > (lastVoice ? 24500 : 10000)
        ) {
          working = true
          rec.stop()
        }
      }, 50)
    } catch (e) {
      failed(e)
    }
  }
  const c = r.clauses[r.index]
  return (
    <>
      <div className="split">
        <strong>{tr(c.title)}</strong>
        <small>
          {r.index + 1} / {r.clauses.length}
        </small>
      </div>
      <div className="captions">
        <b className="line" role="status">
          <Mic />
          {tr(phase || 'Microphone off')}
        </b>
        <p lang={r.lang}>{caption || c.question}</p>
      </div>
      {last && (
        <p>
          <b>{tr('You said')}</b> · {last}
        </p>
      )}
      <p className="note">
        {tr(
          'After starting, speech is sent to Sarvam automatically until you stop. Pause briefly after each answer. Use headphones to avoid echoes. Switching tabs stops the session.',
        )}
      </p>
      <p>
        {commands}
        {tr(' · Stop')}
      </p>
      {phase ? (
        <div className="line wrap">
          <Button kind="danger" onClick={end}>
            <Square />
            {tr('Stop session')}
          </Button>
          <Button onClick={() => session.current?.act('repeat')}>
            <RotateCcw />
            {tr('Repeat')}
          </Button>
          <Button onClick={() => session.current?.act('next')}>
            <SkipForward />
            {tr('Next')}
          </Button>
        </div>
      ) : (
        <Button kind="solid" disabled={!live} onClick={begin}>
          <Mic />
          {tr('Start conversation')}
        </Button>
      )}
      {!live && <p>{tr('Connect Sarvam for live conversation.')}</p>}
      {error && (
        <p role="alert" className="error">
          {tr(error)}
        </p>
      )}
      <details>
        <summary>{tr('Read source passage')}</summary>
        <p translate="no">{c.quote}</p>
      </details>
    </>
  )
}
