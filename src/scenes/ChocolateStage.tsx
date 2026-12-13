import { AnimatePresence, animate, motion, useAnimate, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { useMemo, useRef, useState } from 'react'
import Burst from '../components/Burst'
import ChocolateBar from '../components/ChocolateBar'
import SoftButton from '../components/SoftButton'
import { useBarWidth } from '../lib/layout'
import { range, seeded } from '../lib/random'
import { wait } from '../lib/scenes'
import { sfx } from '../lib/sound'

const ease = [0.22, 1, 0.36, 1] as const

type Props = {
  scene: 'unwrap' | 'bite'
  onUnwrapped: () => void
  onBitten: () => void
}

/**
 * Scenes 3 (unwrap) and 4 (bite) share one stage so the chocolate never jumps between them.
 * Each scene keeps its own state; only the bar itself is shared.
 */
export default function ChocolateStage({ scene, onUnwrapped, onBitten }: Props) {
  const reduce = useReducedMotion()
  const barW = useBarWidth()
  const barH = (barW * 300) / 210

  // scene 3 state
  const [unwrap, setUnwrap] = useState<'idle' | 'unwrapping' | 'done'>('idle')
  const peel = useMotionValue(0)
  const [sparkle, setSparkle] = useState(0)

  // scene 4 state
  const [bite, setBite] = useState<'ready' | 'biting' | 'done'>('ready')

  const busy = useRef(false)
  const [scope, animateIn] = useAnimate<HTMLDivElement>()

  async function startUnwrap() {
    if (scene !== 'unwrap' || busy.current) return
    busy.current = true
    setUnwrap('unwrapping')
    const k = reduce ? 0.4 : 1

    setSparkle((s) => s + 1)
    sfx.sleeve()
    await wait(950 * k)

    sfx.crinkle(2.6 * k)
    const ticker = reduce ? 0 : window.setInterval(() => setSparkle((s) => s + 1), 520)
    await animate(peel, 1, { duration: 2.6 * k, ease: [0.42, 0, 0.32, 1] })
    window.clearInterval(ticker)
    setSparkle((s) => s + 1)
    setUnwrap('done')
    await wait(700 * k)
    busy.current = false
    onUnwrapped()
  }

  async function takeBite() {
    if (scene !== 'bite' || busy.current || bite !== 'ready') return
    busy.current = true
    setBite('biting')
    sfx.crunch()
    sfx.hearts(0.35)
    if (!reduce) {
      animateIn(
        '[data-chomp]',
        { scaleY: [1, 0.95, 1.04, 0.99, 1], scaleX: [1, 1.03, 0.98, 1, 1], rotate: [0, -2.5, 1.5, 0, 0], y: [0, 4, -10, 0, 0] },
        { duration: 0.85, times: [0, 0.15, 0.45, 0.75, 1], ease: 'easeOut' },
      )
    }
    await wait(1900)
    setBite('done')
    onBitten()
  }

  const bitten = bite !== 'ready'

  return (
    <div ref={scope} className="relative h-full w-full">
      {/* words above the chocolate */}
      <div
        className="absolute inset-x-0 flex flex-col items-center justify-end px-7 text-center"
        style={{ bottom: `calc(50% + ${barH / 2 + 26}px)`, top: 40 }}
      >
        <AnimatePresence mode="wait">
          {scene === 'unwrap' ? (
            <motion.p
              key="sweet"
              className="serif-soft max-w-[22ch] text-[clamp(1.55rem,6.6vw,2.05rem)] italic leading-[1.2] text-cocoa"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.45 } }}
              transition={{ duration: 1, delay: 0.5, ease }}
            >
              {'Well... you deserve something sweet\u00a0today.\u00a0🍫'}
            </motion.p>
          ) : (
            <motion.p
              key="bite"
              className="serif-soft max-w-[22ch] text-[clamp(1.55rem,6.6vw,2.05rem)] italic leading-[1.2] text-cocoa"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease }}
            >
              {'Okay, now take a little\u00a0bite.\u00a0🤎'}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* the chocolate */}
      <div
        className="absolute left-1/2 top-1/2"
        style={{ width: barW, height: barH, marginLeft: -barW / 2, marginTop: -barH / 2 }}
      >
        <motion.div
          className="h-full w-full"
          animate={reduce || unwrap === 'unwrapping' || bite === 'biting' ? { y: 0 } : { y: [0, -7, 0] }}
          transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <motion.div
            data-chomp
            className={`relative h-full w-full touch-manipulation ${scene === 'unwrap' && unwrap === 'idle' ? 'cursor-pointer' : ''}`}
            style={{ originX: 0.5, originY: 0.8 }}
            onClick={startUnwrap}
            whileTap={scene === 'unwrap' && unwrap === 'idle' ? { scale: 0.97 } : undefined}
            role={scene === 'unwrap' ? 'button' : 'img'}
            tabIndex={scene === 'unwrap' && unwrap === 'idle' ? 0 : -1}
            aria-label={scene === 'unwrap' ? 'Tap the chocolate to unwrap it' : 'A chocolate bar'}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && startUnwrap()}
          >
            <ChocolateBar
              className="h-full w-full"
              sleeveOff={unwrap !== 'idle'}
              peel={peel}
              wrapped={unwrap !== 'done' && scene === 'unwrap'}
              bitten={bitten}
            />
          </motion.div>

          {/* sparkles that follow the peeling edge */}
          {!reduce && <PeelSparkles peel={peel} seed={sparkle} />}

          {/* crumbs, a little "mmm", and hearts when the bite lands */}
          {bitten && !reduce && <Crumbs />}
          {bitten && (
            <motion.span
              className="font-hand pointer-events-none absolute -right-[18%] -top-[9%] rotate-[8deg] text-[1.7rem] text-rose"
              initial={{ opacity: 0, scale: 0.6, y: 6 }}
              animate={{ opacity: [0, 1, 1, 0], scale: 1, y: -8 }}
              transition={{ duration: 1.8, delay: 0.15, times: [0, 0.2, 0.75, 1] }}
            >
              mmm…
            </motion.span>
          )}
          {bitten && !reduce && (
            <div className="pointer-events-none absolute left-1/2 top-[30%] h-0 w-0">
              <Burst seed={7} count={10} spread={120} sparkles={false} lift={110} delay={0.2} />
            </div>
          )}
        </motion.div>
      </div>

      {/* words / button below the chocolate */}
      <div
        className="absolute inset-x-0 flex flex-col items-center px-6 text-center"
        style={{ top: `calc(50% + ${barH / 2 + 30}px)` }}
      >
        <AnimatePresence mode="wait">
          {scene === 'unwrap' ? (
            <motion.p
              key="hint"
              className="font-hand text-[1.6rem] leading-tight text-rose"
              initial={{ opacity: 0 }}
              animate={{ opacity: unwrap === 'idle' ? 1 : 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, delay: unwrap === 'idle' ? 1.6 : 0 }}
            >
              <motion.span
                className="inline-block"
                animate={reduce ? {} : { y: [0, -3, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              >
                Tap the chocolate to unwrap it.
              </motion.span>
            </motion.p>
          ) : (
            <motion.div
              key="bite-btn"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: bite === 'ready' ? 1 : 0, y: 0 }}
              transition={{ duration: 0.8, delay: bite === 'ready' ? 0.9 : 0, ease }}
            >
              <SoftButton onClick={takeBite} disabled={bite !== 'ready'}>
                Take a bite 🍫
              </SoftButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

/** Little glints that ride along the line where the foil is curling away. */
function PeelSparkles({ peel, seed }: { peel: ReturnType<typeof useMotionValue<number>>; seed: number }) {
  const top = useTransform(peel, (v) => `${Math.min(98, v * 100)}%`)
  if (seed === 0) return null
  return (
    <motion.div className="pointer-events-none absolute inset-x-0 h-0" style={{ top }}>
      {[0.18, 0.5, 0.82].map((x, i) => (
        <div key={i} className="absolute top-0 h-0 w-0" style={{ left: `${x * 100}%` }}>
          <Burst seed={seed * 3 + i} count={3} spread={46} hearts={false} lift={10} />
        </div>
      ))}
    </motion.div>
  )
}

function Crumbs() {
  const crumbs = useMemo(() => {
    const r = seeded(31)
    return Array.from({ length: 11 }, () => ({
      x: range(r, -10, 70),
      up: range(r, 20, 60),
      fall: range(r, 60, 160),
      size: range(r, 3, 7),
      rot: range(r, -200, 200),
      d: range(r, 1.4, 2.2),
      shape: r() > 0.5 ? '50% 0, 100% 60%, 40% 100%, 0 40%' : '20% 0, 100% 20%, 80% 100%, 0 70%',
      color: r() > 0.5 ? '#5a3324' : '#7a4a34',
    }))
  }, [])

  return (
    <div className="pointer-events-none absolute right-[10%] top-[6%] h-0 w-0" aria-hidden="true">
      {crumbs.map((c, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{ width: c.size, height: c.size, background: c.color, clipPath: `polygon(${c.shape})` }}
          initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
          animate={{ x: c.x, y: [0, -c.up, c.fall], opacity: [0, 1, 1, 0], rotate: c.rot }}
          transition={{ duration: c.d, delay: 0.08, times: [0, 0.25, 1], ease: 'easeOut', opacity: { times: [0, 0.1, 0.7, 1], duration: c.d } }}
        />
      ))}
    </div>
  )
}
