import { useState } from 'react'
import { links, navItems } from '../content'
import { scrollToHash } from '../scroll'
import { AccentToggle } from './AccentToggle'
import { MascotStill } from './Mascot'
import { PaletteToggle } from './PaletteToggle'

export function Nav({ onPrev, onNext }: { onPrev: () => void; onNext: () => void }) {
  const [open, setOpen] = useState(false)

  function go(hash: string) {
    const id = hash.replace('#', '')
    history.replaceState(null, '', hash)
    scrollToHash(id)
    setOpen(false)
  }

  return (
    <header className="site-header">
      <a
        className="skip-link"
        href="#about"
        onClick={(event) => {
          event.preventDefault()
          go('#about')
        }}
      >
        Skip to content
      </a>
      <div className="nav-bar">
        <a
          className="brand"
          href="#about"
          onClick={(event) => {
            event.preventDefault()
            go('#about')
          }}
        >
          <MascotStill />
          João Gil Ribeiro
        </a>
        <button
          className="nav-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
        <nav id="site-nav" className={open ? 'site-nav is-open' : 'site-nav'} aria-label="Sections">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              data-accent={item.href.slice(1)}
              onClick={(event) => {
                event.preventDefault()
                go(item.href)
              }}
            >
              {item.label}
            </a>
          ))}
          <a className="nav-out" href={links.github}>
            GitHub
          </a>
          <a href={links.linkedin}>LinkedIn</a>
        </nav>
        <div className="rail-controls">
          <button type="button" onClick={onPrev} aria-label="Previous panel">
            ‹
          </button>
          <button type="button" onClick={onNext} aria-label="Next panel">
            ›
          </button>
        </div>
      </div>
      <div className="review-row">
        <PaletteToggle />
        <AccentToggle />
      </div>
    </header>
  )
}
