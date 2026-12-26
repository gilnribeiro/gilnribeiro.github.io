import { useEffect, useRef } from 'react'
import { CustomCursor } from './components/CustomCursor'
import { Mascot } from './components/Mascot'
import { Nav } from './components/Nav'
import { Panel } from './components/Panel'
import { scrollToHash } from './scroll'
import { About } from './sections/About'
import { Elsewhere } from './sections/Elsewhere'
import { Experience } from './sections/Experience'
import { Pipelines } from './sections/Pipelines'
import { Platforms } from './sections/Platforms'
import { Work } from './sections/Work'

export default function App() {
  const railRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) {
      return
    }
    scrollToHash(id)
  }, [])

  function shift(direction: -1 | 1) {
    const rail = railRef.current
    const panel = rail?.querySelector('.panel')
    if (!rail || !(panel instanceof HTMLElement)) {
      return
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const gap = 16
    rail.scrollBy({
      left: direction * (panel.offsetWidth + gap),
      behavior: reduce ? 'auto' : 'smooth',
    })
  }

  return (
    <div className="workspace">
      <CustomCursor />
      <Mascot />
      <Nav onPrev={() => shift(-1)} onNext={() => shift(1)} />
      <main className="rail" ref={railRef}>
        <Panel id="about" label="About">
          <About />
        </Panel>
        <Panel id="career" label="Career">
          <Experience />
        </Panel>
        <Panel id="work" label="Work">
          <Work />
        </Panel>
        <Panel id="platforms" label="Platforms">
          <Platforms />
        </Panel>
        <Panel id="pipelines" label="Pipelines">
          <Pipelines />
        </Panel>
        <Panel id="elsewhere" label="Notes, interests, contact">
          <Elsewhere />
        </Panel>
      </main>
    </div>
  )
}
