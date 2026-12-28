import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LightBleed, Smoke, Spotlight } from '../components/Fog'
import { LogoWatermark } from '../components/Logo'
import PremiereIntro from '../components/PremiereIntro'
import PremierePlayer from '../components/PremierePlayer'
import { HERO_HIDDEN as HIDDEN, HERO_SHOWN as SHOWN, heroEnter as enter } from '../components/ui'
import { getLivePremiere } from '../data/premieres'
import { premiereIntroIsDue, useEntranceCue } from '../lib/intro'

const block = (e) => e.preventDefault()

/** One page for every Premiere. The content comes from data/premieres.js. */
export default function Premiere() {
  const { slug } = useParams()
  const premiere = getLivePremiere(slug)
  const cue = useEntranceCue()
  const column = useRef(null)
  const [intro, setIntro] = useState(() => premiereIntroIsDue(premiere))
  const endIntro = useCallback(() => setIntro(false), [])

  // Save and print shortcuts, while this page is open.
  useEffect(() => {
    if (!premiere) return
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && ['s', 'p'].includes(e.key.toLowerCase())) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [premiere])

  // Switched off, or never existed: back to the slate.
  if (!premiere) return <Navigate to="/productions" replace />

  return (
    <>
      <title>{`${premiere.title} | BOA Network`}</title>
      <meta name="robots" content="noindex, nofollow" />

      {intro && <PremiereIntro premiere={premiere} target={column} onDone={endIntro} />}

      <section
        inert={intro}
        aria-labelledby="premiere-title"
        className="premiere-lock relative"
        onContextMenu={block}
        onDragStart={block}
        onCopy={block}
      >
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <LogoWatermark className="-right-[30%] top-[16%] w-[120vw] md:-right-[6%] md:top-[14%] md:w-[52vw]" opacity={0.04} />
          <Smoke />
          <Spotlight className="-left-[40%] bottom-[-10%] h-[80%] w-[150vw] sm:-left-[15%] sm:w-[80vw]" />
          <LightBleed className="-right-[30%] top-0 h-[90vh] w-[90vw] sm:w-[55vw]" />
          <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-obsidian via-obsidian/70 to-transparent" />
        </div>

        <div className="container-x relative pb-20 pt-28 sm:pb-28 sm:pt-32">
          {/* Opacity only: a transform here would break the iPhone fullscreen fallback.
              Above the site's grain and vignette, so they never sit on the film. */}
          <motion.div
            ref={column}
            className="premiere-column relative z-[46]"
            initial={{ opacity: 0 }}
            animate={cue ? { opacity: 1 } : undefined}
            transition={{ duration: 0.9, ease: 'linear' }}
          >
            <PremierePlayer premiere={premiere} />
          </motion.div>

          <div className="premiere-column mt-9 flex flex-col gap-6 sm:mt-12 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
            <motion.h1
              id="premiere-title"
              className="title-serif pb-[0.12em] text-[clamp(3.25rem,8vw,7.5rem)] italic"
              initial={HIDDEN}
              animate={cue ? SHOWN : undefined}
              transition={enter(0.15)}
            >
              {premiere.title}
            </motion.h1>
            <motion.div
              className="space-y-3 pb-3 lg:text-right"
              initial={HIDDEN}
              animate={cue ? SHOWN : undefined}
              transition={enter(0.25)}
            >
              <p className="text-lg text-bone/85 sm:text-xl">Watch exclusively on BOA NETWORK</p>
              <p className="hud-label !text-gold">General release coming soon</p>
            </motion.div>
          </div>

          {premiere.about && (
            <motion.section
              aria-labelledby="premiere-about"
              className="premiere-column mt-10 grid gap-6 border-t border-bone/15 pt-9 sm:mt-14 sm:pt-12 lg:grid-cols-12 lg:gap-12"
              initial={HIDDEN}
              animate={cue ? SHOWN : undefined}
              transition={enter(0.35)}
            >
              <h2 id="premiere-about" className="title-serif text-3xl sm:text-4xl lg:col-span-4">
                {premiere.about.heading}
              </h2>
              <div className="space-y-5 lg:col-span-8">
                {premiere.about.text.map((paragraph) => (
                  <p key={paragraph} className="max-w-[65ch] text-base leading-relaxed text-bone/85 sm:text-lg">
                    {paragraph}
                  </p>
                ))}
                <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-2">
                  {premiere.about.details.map((detail) => (
                    <li key={detail} className="text-sm text-bone/70">{detail}</li>
                  ))}
                </ul>
              </div>
            </motion.section>
          )}
        </div>
      </section>
    </>
  )
}
