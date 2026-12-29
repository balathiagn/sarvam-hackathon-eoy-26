import { tr } from './translate'
import { useState } from 'react'
import { Map, ArrowRight } from 'lucide-react'
import { Modal, Button } from './ui'
import { revisit, understanding } from './checks'
import type { Review } from './model'
export function MapButton({
  r,
  move,
  revise,
}: {
  r: Review
  move: (i: number) => void
  revise: (items: number[]) => void
}) {
  const [open, show] = useState(false)
  const order = revisit(r.clauses)
  return (
    <>
      <Button
        onClick={() => {
          window.dispatchEvent(new Event('stop-lesson'))
          show(true)
        }}
      >
        <Map />
        {tr('Understanding map')}
      </Button>
      {open && (
        <Modal title={tr('Understanding map')} close={() => show(false)}>
          <p className="note">
            {tr(
              'Explore your latest answers by topic. Revisit starts with misunderstandings, followed by unanswered clauses.',
            )}
          </p>
          <div className="map-list">
            {r.clauses.map((c, i) => {
              const status = understanding(c),
                last = c.practice?.at(-1)
              return (
                <section key={c.id}>
                  <button
                    onClick={() => {
                      show(false)
                      move(i)
                    }}
                    className="split wrap"
                  >
                    <span>
                      <small>
                        {tr(c.category)}
                        {tr(' · p. ')}
                        {c.page}
                      </small>
                      <strong>{tr(c.title)}</strong>
                    </span>
                    <span
                      className={
                        'tag ' +
                        (order.includes(i)
                          ? c.attempts || last
                            ? 'different'
                            : ''
                          : 'consistent')
                      }
                    >
                      {tr(status)}
                    </span>
                    <ArrowRight />
                  </button>
                  {last && (
                    <details>
                      <summary>{tr('Latest practice')}</summary>
                      <p lang={r.lang}>{last.question}</p>
                      <p>{last.answer}</p>
                      <p lang={r.lang}>{last.feedback}</p>
                    </details>
                  )}
                </section>
              )
            })}
          </div>
          {!!order.length && (
            <Button
              kind="solid"
              onClick={() => {
                show(false)
                revise(order)
              }}
            >
              {tr('Revisit unclear clauses · ')}
              {order.length}
            </Button>
          )}
        </Modal>
      )}
    </>
  )
}
