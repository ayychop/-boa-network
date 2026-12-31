import { Suspense } from 'react'
import { createPortal } from 'react-dom'
import { BrowserRouter, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { MotionConfig, motion } from 'framer-motion'
import SmoothScroll from './components/SmoothScroll'
import Loader from './components/Loader'
import Fog from './components/Fog'
import Nav from './components/Nav'
import Footer from './components/Footer'
import Home from './pages/Home'
import PageError from './components/PageError'
import { lazyPage } from './lib/lazyPage'
import { getLivePremiere } from './data/premieres'
import { premiereIntroIsDue } from './lib/intro'

const About = lazyPage(() => import('./pages/About'))
const Productions = lazyPage(() => import('./pages/Productions'))
const loadPremiere = () => import('./pages/Premiere')
const Premiere = lazyPage(loadPremiere)
const Talent = lazyPage(() => import('./pages/Talent'))
const TalentProfile = lazyPage(() => import('./pages/TalentProfile'))
const Access = lazyPage(() => import('./pages/Access'))
const Contact = lazyPage(() => import('./pages/Contact'))
const PrivacyPolicy = lazyPage(() => import('./pages/PrivacyPolicy'))
const Terms = lazyPage(() => import('./pages/Terms'))
const CommunityGuidelines = lazyPage(() => import('./pages/CommunityGuidelines'))
const ChildSafety = lazyPage(() => import('./pages/ChildSafety'))
const DeleteAccount = lazyPage(() => import('./pages/DeleteAccount'))
const NotFound = lazyPage(() => import('./pages/NotFound'))

// Fetched quietly once the site has settled, so pressing Play Episode opens straight away.
if (typeof window !== 'undefined') window.addEventListener('load', () => setTimeout(() => loadPremiere().catch(() => {}), 3000), { once: true })

/** Black until the Premiere page arrives, so the menu never flashes before its opening. */
function PremiereCurtain() {
  const { slug } = useParams()
  if (!premiereIntroIsDue(getLivePremiere(slug))) return <div className="min-h-viewport" />
  return createPortal(<div className="fixed inset-0 z-[130] bg-black" />, document.body)
}

function Pages() {
  const location = useLocation()
  return (
    <motion.main
      key={location.pathname}
      id="main"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.9, ease: [0.87, 0, 0.13, 1] }}
      className="min-h-viewport overflow-x-clip"
    >
      <PageError>
      <Suspense fallback={<div className="min-h-viewport" />}>
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/productions" element={<Productions />} />
          <Route path="/premiere/:slug" element={<Suspense fallback={<PremiereCurtain />}><Premiere /></Suspense>} />
          <Route path="/talent" element={<Talent />} />
          <Route path="/talent/:slug" element={<TalentProfile />} />
          <Route path="/access" element={<Access />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/community-guidelines" element={<CommunityGuidelines />} />
          <Route path="/child-safety" element={<ChildSafety />} />
          <Route path="/delete-account" element={<DeleteAccount />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      </PageError>
    </motion.main>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-gold focus:px-5 focus:py-3 focus:text-obsidian"
        >
          Skip to content
        </a>
        <SmoothScroll />
        <Loader />
        <Nav />
        <Pages />
        <Footer />
        {/* Atmosphere sits above content, below the nav. */}
        <Fog />
        <div className="atmos" aria-hidden="true" />
      </BrowserRouter>
    </MotionConfig>
  )
}
