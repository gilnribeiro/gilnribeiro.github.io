import type { ReactNode } from 'react'

export function Panel({
  id,
  label,
  children,
}: {
  id: string
  label: string
  children: ReactNode
}) {
  return (
    <section className="panel" id={id} data-accent={id} aria-labelledby={`${id}-label`}>
      <header className="panel-head">
        <p className="label" id={`${id}-label`}>
          {label}
        </p>
      </header>
      <div className="panel-body">{children}</div>
    </section>
  )
}
