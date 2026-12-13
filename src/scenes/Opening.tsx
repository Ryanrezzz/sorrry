import { motion, type MotionValue, useAnimate, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { useRef, useState } from 'react'
import SoftButton from '../components/SoftButton'
import { HEART_PATH } from '../components/shapes'
import { wait } from '../lib/scenes'
import { music } from '../lib/music'
import { sfx } from '../lib/sound'

const ease = [0.22, 1, 0.36, 1] as const

export default function Opening({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion()
  const [opening, setOpening] = useState(false)
  const busy = useRef(false)
  const [scope, animate] = useAnimate()

  // the flap swings over its hinge; past 90° we see its lined inside and it drops behind the letter
  const flap = useMotionValue(0)
  const liningOpacity = useTransform(flap, [88, 92], [0, 1])
  const flapZ = useTransform(flap, (v): number => (v > 90 ? 1 : 5))

  async function open() {
    if (busy.current) return
    busy.current = true
    setOpening(true)
    const k = reduce ? 0.35 : 1

    music.start() // begins softly from this tap, never on its own
    sfx.seal()
    animate('[data-seal]', { scale: [1, 1.15, 0], rotate: [0, -8, 24], opacity: [1, 1, 0] }, { duration: 0.55 * k })
    await wait(320 * k)
    sfx.paper(0.9)
    await animate(flap, 180, { duration: 0.85 * k, ease: [0.65, 0, 0.35, 1] })
    sfx.paper(0.6)
    await animate('[data-letter]', { y: '-58%' }, { duration: 0.9 * k, ease })
    await animate('[data-envelope]', { scale: 1.06, opacity: 0 }, { duration: 0.7 * k, ease: 'easeIn' })
    onDone()
  }

  return (
    <div ref={scope} className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
      <div className="mb-[min(6vh,44px)] min-h-[118px]">
        <motion.h1
          className="serif-soft text-[clamp(2.6rem,12vw,3.6rem)] font-light italic leading-none text-cocoa"
          initial="hidden"
          animate={opening ? 'gone' : 'shown'}
          variants={{
            hidden: {},
            shown: { transition: { delayChildren: 0.5, staggerChildren: 0.075 } },
            gone: { opacity: 0, y: -10, transition: { duration: 0.5 } },
          }}
          aria-label="Hey, you..."
        >
          {'Hey, you...'.split('').map((ch, i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              className="inline-block whitespace-pre"
              variants={{
                hidden: { opacity: 0, y: 10, filter: 'blur(6px)' },
                shown: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease } },
              }}
            >
              {ch}
            </motion.span>
          ))}
        </motion.h1>

        <motion.p
          className="font-hand mt-4 text-[clamp(1.6rem,7.4vw,2.1rem)] leading-tight text-cocoa-soft"
          initial={{ opacity: 0, y: 8 }}
          animate={opening ? { opacity: 0, y: -8 } : { opacity: 1, y: 0 }}
          transition={opening ? { duration: 0.4 } : { delay: 2.3, duration: 1, ease }}
        >
          {'I have a little something for\u00a0you.\u00a0❤️'}
        </motion.p>
      </div>

      {/* the envelope */}
      <motion.div
        data-envelope
        className="relative"
        initial={{ opacity: 0, y: 24, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 1.2, ease }}
      >
        <motion.div
          animate={reduce || opening ? { y: 0, rotate: 0 } : { y: [0, -9, 0], rotate: [-1.2, 1, -1.2] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <button
            type="button"
            onClick={open}
            disabled={opening}
            aria-label="Open your surprise"
            className="relative block aspect-[1.5] w-[min(74vw,300px)] cursor-pointer outline-none [perspective:900px]"
          >
            <Envelope flap={flap} liningOpacity={liningOpacity} flapZ={flapZ} />
          </button>
        </motion.div>
        <div
          className="mx-auto mt-3 h-4 w-[78%] rounded-[50%]"
          style={{ background: 'radial-gradient(closest-side, rgba(90,50,40,.22), rgba(90,50,40,0))' }}
        />
      </motion.div>

      <motion.div
        className="mt-[min(5vh,36px)]"
        initial={{ opacity: 0, y: 10 }}
        animate={opening ? { opacity: 0, y: 8 } : { opacity: 1, y: 0 }}
        transition={opening ? { duration: 0.35 } : { delay: 3.6, duration: 0.9, ease }}
      >
        <SoftButton onClick={open} disabled={opening}>
          Open your surprise
        </SoftButton>
      </motion.div>
    </div>
  )
}

type EnvelopeProps = {
  flap: MotionValue<number>
  liningOpacity: MotionValue<number>
  flapZ: MotionValue<number>
}

const lining =
  'radial-gradient(circle at 25% 25%, rgba(255,255,255,.55) 1.2px, transparent 1.6px) 0 0 / 11px 11px,' +
  'radial-gradient(circle at 75% 75%, rgba(180,84,92,.25) 1.2px, transparent 1.6px) 0 0 / 11px 11px,' +
  'linear-gradient(180deg, #edb9b2, #e4a7a0)'

function Envelope({ flap, liningOpacity, flapZ }: EnvelopeProps) {
  return (
    <div className="absolute inset-0">
      {/* back + inner lining */}
      <div className="absolute inset-0 overflow-hidden rounded-[10px]" style={{ background: '#e6cdbd' }}>
        <div className="absolute inset-x-0 top-0 h-[62%]" style={{ background: lining }} />
      </div>

      {/* the letter peeking out */}
      <div data-letter className="absolute inset-x-[7%] top-[7%] bottom-[5%] z-[2]">
        <div
          className="flex h-full w-full flex-col items-center justify-start rounded-[6px] pt-[9%]"
          style={{
            background: 'linear-gradient(180deg,#fffaf3,#f8efe4)',
            boxShadow: '0 1px 0 rgba(255,255,255,.8) inset, 0 4px 14px -8px rgba(80,40,30,.4)',
          }}
        >
          <span className="font-hand text-[clamp(1.3rem,6.4vw,1.75rem)] leading-none text-rose">for you</span>
          <svg viewBox="0 0 24 24" className="mt-1 w-4 fill-rose-soft" aria-hidden="true">
            <path d={HEART_PATH} />
          </svg>
        </div>
      </div>

      {/* front pockets */}
      <svg viewBox="0 0 300 200" preserveAspectRatio="none" className="absolute inset-0 z-[3] h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="env-l" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#f1e0d1" />
            <stop offset="1" stopColor="#f6e9dc" />
          </linearGradient>
          <linearGradient id="env-r" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#efddcd" />
            <stop offset="1" stopColor="#f5e7da" />
          </linearGradient>
          <linearGradient id="env-b" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#f8ece0" />
            <stop offset="1" stopColor="#f2e1d2" />
          </linearGradient>
        </defs>
        <path d="M0 10 Q0 0 10 0 L150 112 L10 200 Q0 200 0 190 Z" fill="url(#env-l)" />
        <path d="M300 10 Q300 0 290 0 L150 112 L290 200 Q300 200 300 190 Z" fill="url(#env-r)" />
        <path d="M0 192 L138 98 Q150 90 162 98 L300 192 Q300 200 290 200 L10 200 Q0 200 0 192 Z" fill="url(#env-b)" />
        <path d="M2 192 L138 98 Q150 90 162 98 L298 192" fill="none" stroke="#dcc3b0" strokeWidth="1" opacity=".8" />
      </svg>

      {/* the flap */}
      <motion.div
        className="absolute inset-x-0 top-0 h-[60%]"
        style={{ rotateX: flap, transformOrigin: '50% 0%', zIndex: flapZ, transformPerspective: 900 }}
      >
        <div
          className="absolute inset-0"
          style={{
            clipPath: 'polygon(0 0, 100% 0, 52% 96%, 50% 100%, 48% 96%)',
            background: 'linear-gradient(180deg, #f6eadf 0%, #efdccb 100%)',
            filter: 'drop-shadow(0 2px 2px rgba(80,40,30,.15))',
          }}
        />
        <motion.div
          className="absolute inset-0"
          style={{
            opacity: liningOpacity,
            clipPath: 'polygon(0 0, 100% 0, 52% 96%, 50% 100%, 48% 96%)',
            background: lining,
          }}
        />
      </motion.div>

      {/* wax seal */}
      <motion.div
        data-seal
        className="absolute left-1/2 top-[60%] z-[6] -ml-[23px] -mt-[23px] h-[46px] w-[46px]"
      >
        <svg viewBox="0 0 48 48" className="h-full w-full drop-shadow-[0_3px_3px_rgba(80,20,25,.35)]" aria-hidden="true">
          <defs>
            <radialGradient id="wax" cx=".38" cy=".32" r=".8">
              <stop offset="0" stopColor="#cf6f73" />
              <stop offset=".6" stopColor="#ad4651" />
              <stop offset="1" stopColor="#8c3540" />
            </radialGradient>
          </defs>
          <path
            d="M24 2.5c3 0 4.6 2.2 7.3 2.9 2.8.7 5.6-.4 7.6 1.6s1.1 4.9 1.9 7.6c.8 2.6 3 4.4 3 7.4s-2.3 4.7-3 7.4c-.8 2.7.3 5.6-1.6 7.6-2 2-4.9 1.2-7.6 2-2.6.8-4.6 3.5-7.6 3.5s-4.9-2.6-7.5-3.4c-2.7-.8-5.7 0-7.7-2s-1.1-4.9-1.9-7.6C4 29.3 2 27.4 2 24.4s2.2-4.8 3-7.5c.7-2.7-.3-5.4 1.7-7.4s4.8-1.1 7.5-1.8C17 7 19 2.5 24 2.5Z"
            fill="url(#wax)"
          />
          <circle cx="24" cy="24" r="13.5" fill="none" stroke="#7f2f39" strokeWidth="1.2" opacity=".55" />
          <g transform="translate(15.6 15.8) scale(.7)">
            <path d={HEART_PATH} fill="#8f3842" transform="translate(.6 .9)" />
            <path d={HEART_PATH} fill="#c9676d" />
          </g>
        </svg>
      </motion.div>
    </div>
  )
}
