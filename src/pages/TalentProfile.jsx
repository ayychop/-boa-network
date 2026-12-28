import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import CinematicImage from '../components/CinematicImage'
import { StatusBadge } from '../components/cards'
import { LightBleed } from '../components/Fog'
import { LogoWatermark } from '../components/Logo'
import { Arrow, HudCorners, MagneticButton, Reveal } from '../components/ui'
import { talent } from '../data/talent'
import { productions } from '../data/productions'
import NotFound from './NotFound'

// Long bios are clamped on mobile with a Read more / Read less toggle; on
// larger screens (sm+) the full bio always shows and the button is hidden.
function Bio({ text }) {
  const [expanded, setExpanded] = useState(false)
  const isLong = text.length > 360
  return (
    <>
      <p className={`lede ${isLong && !expanded ? 'line-clamp-6 sm:line-clamp-none' : ''}`}>{text}</p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-4 text-sm tracking-wide text-gold transition-colors hover:text-bone sm:hidden"
        >
          {expanded ? 'Read less' : 'Read more'}
        </button>
      )}
    </>
  )
}

export default function TalentProfile() {
  const { slug } = useParams()
  const person = talent.find((t) => t.slug === slug)
  if (!person) return <NotFound />

  const credits = (person.credits ?? []).map((c) => productions.find((p) => p.slug === c)).filter(Boolean)
  const enquiry = `/contact?subject=${encodeURIComponent(`Booking enquiry: ${person.name}`)}`

  return (
    <>
      <title>{`${person.name} — BOA Network talent`}</title>
      <section className="relative overflow-hidden pb-24 pt-32 sm:pb-40 sm:pt-44">
        <LightBleed className="-right-[25%] -top-[20%] h-[90vh] w-[90vw] sm:w-[55vw]" />
        <div className="container-x relative">
          <Link to="/talent" className="group mb-10 inline-flex items-center gap-3 text-sm text-mist hover:text-gold">
            <Arrow className="rotate-180 transition-transform duration-500 group-hover:-translate-x-1" />
            All talent
          </Link>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_1fr] lg:gap-20">
            <div className="relative">
              {/* Desktop only: the lockup sits behind the headshot and peeks out
                  below and to the left, leaving the reading column clean. */}
              <LogoWatermark className="hidden -bottom-[22%] -left-[30%] w-[140%] lg:block" opacity={0.035} />
              <Reveal>
                <CinematicImage
                  src={person.image}
                  alt={person.image ? `${person.name} headshot` : ''}
                  name={person.name}
                  ratio="portrait"
                  person
                  priority
                  className="glow-border rounded-2xl"
                >
                  <HudCorners inset="inset-4" />
                </CinematicImage>
              </Reveal>
            </div>

            <div className="flex flex-col justify-end">
              <Reveal as="p" className="hud-label mb-5" y={16}>
                {[person.title ?? person.discipline, person.base].filter(Boolean).join(' · ')}
              </Reveal>
              <Reveal as="h1" className="display-lg" delay={0.05}>
                {person.name}
              </Reveal>
              {person.bio && (
                <Reveal className="mt-8 max-w-xl" delay={0.12}>
                  <Bio text={person.bio} />
                </Reveal>
              )}

              {credits.length > 0 && (
                <Reveal className="mt-12" delay={0.18}>
                  <p className="hud-label mb-4 !text-mist">BOA credits</p>
                  <ul className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                    {credits.map((c) => (
                      <li key={c.slug} className="flex flex-wrap items-center justify-between gap-3 py-4">
                        <span className="flex items-center text-xl font-medium tracking-tight">
                          {c.image && <img src={c.image} alt="" loading="lazy" className="mr-4 w-14 rounded-md" />}
                          {c.title} {c.type && <span className="ml-2 text-sm text-mist">{c.type}</span>}
                        </span>
                        {c.status && <StatusBadge status={c.status} />}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              )}

              <Reveal className="mt-12 flex flex-wrap gap-4" delay={0.24}>
                <MagneticButton to={enquiry}>
                  Enquire about {person.name.split(' ')[0]} <Arrow />
                </MagneticButton>
              </Reveal>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
