import { tr } from './translate'
import React, { useEffect, useRef } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'
import { twMerge } from 'tailwind-merge'
import { clsx } from 'clsx'
import { X, LoaderCircle } from 'lucide-react'
const styles = cva(
  'btn inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50',
  {
    variants: {
      kind: {
        solid: 'solid',
        outline: 'outline-btn',
        ghost: 'ghost',
        danger: 'danger',
      },
    },
    defaultVariants: { kind: 'outline' },
  },
)
export function Button({
  kind,
  asChild,
  className,
  ...props
}: React.ComponentProps<'button'> & {
  kind?: 'solid' | 'outline' | 'ghost' | 'danger'
  asChild?: boolean
}) {
  const C = asChild ? Slot : 'button'
  return <C className={twMerge(clsx(styles({ kind }), className))} {...props} />
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="dialog-body">
        <div className="split">
          <h2>{title}</h2>
          <Button
            kind="ghost"
            className="icon"
            aria-label={tr('Close')}
            onClick={close}
          >
            <X />
          </Button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Busy({ label }: { label: string }) {
  return (
    <div className="line busy" role="status">
      <LoaderCircle className="animate-spin" />
      {tr(label)}
    </div>
  )
}
export function Logo() {
  return (
    <span className="wordmark">
      <svg
        width="39"
        height="39"
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="13" fill="#135947" />
        <g strokeWidth="3.1" strokeLinecap="round">
          <path stroke="#f7fff1" d="M9 17v7m5-12v16m5-20v14m5-10v6" />
          <path stroke="#ffcb74" d="m20 28 5 3 7-12" />
        </g>
      </svg>
      Samjhauta
    </span>
  )
}
