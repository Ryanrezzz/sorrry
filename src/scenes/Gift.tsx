import { motion, useAnimate, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import Burst from '../components/Burst'
import ChocolateBar from '../components/ChocolateBar'
import { barWidth } from '../lib/layout'
import { wait } from '../lib/scenes'
import { sfx } from '../lib/sound'

type Stage = 'idle' | 'opening' | 'popped' | 'handoff'

const ease = [0.22, 1, 0.36, 1] as const

/*
 * Box geometry, in the SVG's 290×300 user space (a gentle oblique view: front face + right side + top).
 *   front  (40,150)–(210,285)          side  offset by (+40,−25)
 *   lid    overhangs by 6, top offset by (+42,−26)
 */
export default function Gift({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion()
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const [stage, setStage] = useState<Stage>('idle')
  const [burst, setBurst] = useState(0)
  const busy = useRef(false)
  const slotRef = useRef<HTMLDivElement>(null)

  const shake = (strength = 1) =>
    animate(
      '[data-box]',
      { rotate: [0, -3 * strength, 3 * strength, -2 * strength, 1.5 * strength, 0], y: [0, -6, 0, -3, 0, 0] },
      { duration: 0.6, ease: 'easeInOut' },
    )

  // a small, occasional nudge so it's obvious the box wants to be tapped
  useEffect(() => {
    if (reduce || stage !== 'idle') return
    const t = setInterval(() => {
      if (!busy.current) shake(0.7)
    }, 3800)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, stage])

  async function open() {
    if (busy.current) return
    busy.current = true
    setStage('opening')
    const k = reduce ? 0.4 : 1

    sfx.shake()
    if (!reduce) await shake(1.3)

    // 1 · the bow loosens and slips apart
    sfx.ribbon()
    animate('[data-loop-l]', { scale: [1, 1.12, 0.15], rotate: [0, 12, -55], opacity: [1, 1, 0] }, { duration: 0.95 * k, ease: 'easeInOut' })
    animate('[data-loop-r]', { scale: [1, 1.12, 0.15], rotate: [0, -12, 55], opacity: [1, 1, 0] }, { duration: 0.95 * k, ease: 'easeInOut' })
    animate('[data-knot]', { scale: [1, 1.2, 0], opacity: [1, 1, 0] }, { duration: 0.45 * k, delay: 0.5 * k })
    animate('[data-tail-l]', { y: [0, 6, 150], x: [0, -4, -36], rotate: [0, -8, -50], opacity: [1, 1, 0] }, { duration: 1.2 * k, delay: 0.35 * k, ease: 'easeIn' })
    animate('[data-tail-r]', { y: [0, 6, 150], x: [0, 4, 36], rotate: [0, 8, 50], opacity: [1, 1, 0] }, { duration: 1.2 * k, delay: 0.4 * k, ease: 'easeIn' })
    await wait(800 * k)
    animate('[data-band-v]', { opacity: 0, y: 14 }, { duration: 0.6 * k, ease: 'easeIn' })
    await animate('[data-band-h]', { opacity: 0, x: 14 }, { duration: 0.6 * k, ease: 'easeIn' })

    // 2 · the lid lifts and drifts away
    sfx.lid()
    animate('[data-glow]', { opacity: [0, 1] }, { duration: 1.1 * k, delay: 0.3 * k })
    await animate(
      '[data-lid]',
      { y: [0, -18, -130], x: [0, -4, -80], rotate: [0, -3, -26], opacity: [1, 1, 0] },
      { duration: 1.15 * k, times: [0, 0.3, 1], ease: 'easeInOut' },
    )

    // 3 · the chocolate pops out
    const slot = slotRef.current!.getBoundingClientRect()
    setStage('popped')
    setBurst((b) => b + 1)
    sfx.pop()
    animate(
      '[data-choco]',
      { y: -slot.height * 1.62, scale: 1.16, rotate: [0, -6, 3, 0] },
      reduce ? { duration: 0.4 } : { type: 'spring', stiffness: 160, damping: 11, mass: 0.9, rotate: { duration: 1.1 } },
    )
    await wait(1900 * k)

    // 4 · hand the chocolate to the centre of the screen for the next scene
    const view = scope.current.getBoundingClientRect()
    const target = barWidth(view.width, view.height)
    setStage('handoff')
    animate('[data-boxbody]', { y: 40, opacity: 0 }, { duration: 0.45 * k, ease: 'easeIn' })
    animate('[data-glow]', { opacity: 0 }, { duration: 0.6 * k })
    animate('[data-hint]', { opacity: 0 }, { duration: 0.3 })
    await animate(
      '[data-choco]',
      {
        x: view.left + view.width / 2 - (slot.left + slot.width / 2),
        y: view.top + view.height / 2 - (slot.top + slot.height / 2),
        scale: target / slot.width,
        rotate: 0,
      },
      { duration: 1.05 * k, ease },
    )
    onDone()
  }

  return (
    <div ref={scope} className="relative h-full w-full">
      <div className="absolute left-1/2 top-1/2 w-[min(82vw,340px)] -translate-x-1/2 -translate-y-[46%]">
        <motion.div
          data-box
          className="relative aspect-[290/300] w-full cursor-pointer select-none"
          initial={{ opacity: 0, y: 30, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.1, ease }}
          onClick={open}
          onHoverStart={() => !busy.current && !reduce && shake(0.6)}
          whileTap={stage === 'idle' ? { scale: 0.97 } : undefined}
          role="button"
          tabIndex={0}
          aria-label="Open the gift box"
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && open()}
        >
          {/* light that spills out once the lid is off */}
          <div data-glow className="pointer-events-none absolute inset-0 opacity-0">
            <div
              className="absolute left-1/2 top-[44%] aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2"
              style={{
                clipPath: 'inset(0 0 50% 0)',
                background:
                  'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,239,214,0) 0deg 7deg, rgba(255,239,214,.75) 9deg 12deg, rgba(255,239,214,0) 14deg 22deg)',
                WebkitMaskImage: 'radial-gradient(closest-side, #000 10%, transparent 100%)',
                maskImage: 'radial-gradient(closest-side, #000 10%, transparent 100%)',
              }}
            />
            <div
              className="absolute left-[18%] right-[8%] top-[22%] h-[36%]"
              style={{ background: 'radial-gradient(closest-side, rgba(255,240,214,.95), rgba(255,240,214,0))' }}
            />
          </div>

          <div data-boxbody className="absolute inset-0">
            <div
              className="absolute -bottom-[3%] left-[8%] right-[2%] h-[9%] rounded-[50%]"
              style={{ background: 'radial-gradient(closest-side, rgba(90,40,35,.32), rgba(90,40,35,0))' }}
            />
            <BoxBack />
          </div>

          {/* the chocolate waits inside, between the back and front of the box */}
          <div
            ref={slotRef}
            className="absolute"
            style={{ left: '35.5%', width: '29%', top: '52.5%', zIndex: stage === 'handoff' ? 5 : undefined }}
          >
            <motion.div data-choco style={{ originX: 0.5, originY: 0.5 }}>
              <ChocolateBar />
            </motion.div>
          </div>

          <div data-boxbody className="pointer-events-none absolute inset-0">
            <BoxFront />
          </div>

          <div className="pointer-events-none absolute left-1/2 top-[40%] h-0 w-0">
            {burst > 0 && !reduce && <Burst seed={burst} count={18} spread={150} lift={70} />}
          </div>
        </motion.div>

        <motion.p
          data-hint
          className="font-hand mt-8 text-center text-[1.55rem] text-cocoa-soft"
          initial={{ opacity: 0 }}
          animate={{ opacity: stage === 'idle' ? 1 : 0 }}
          transition={{ duration: 0.8, delay: stage === 'idle' ? 1.4 : 0 }}
        >
          go on, tap the box ♡
        </motion.p>
      </div>
    </div>
  )
}

function BoxBack() {
  return (
    <svg viewBox="0 0 290 300" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="gb-inside" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8f4c4d" />
          <stop offset="1" stopColor="#c27d7b" />
        </linearGradient>
      </defs>
      {/* inside of the box, seen through the opening */}
      <path d="M40 150 L80 125 L250 125 L210 150 Z" fill="url(#gb-inside)" />
      <path d="M80 125 L80 140 L56 150 L40 150 Z" fill="#7d3f42" opacity=".55" />
    </svg>
  )
}

function BoxFront() {
  return (
    <svg viewBox="0 0 290 300" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="gb-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7d4cf" />
          <stop offset="1" stopColor="#eab0ab" />
        </linearGradient>
        <linearGradient id="gb-side" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dd9f9b" />
          <stop offset="1" stopColor="#c7898a" />
        </linearGradient>
        <linearGradient id="gb-lidtop" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#f9ddd8" />
          <stop offset="1" stopColor="#fbe9e5" />
        </linearGradient>
        <linearGradient id="gb-lidfront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f5cdc8" />
          <stop offset="1" stopColor="#e9afaa" />
        </linearGradient>
        <linearGradient id="gb-satin-v" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9b3f49" />
          <stop offset=".35" stopColor="#c86a72" />
          <stop offset=".5" stopColor="#e09aa0" />
          <stop offset=".7" stopColor="#bb5a63" />
          <stop offset="1" stopColor="#933a44" />
        </linearGradient>
        <linearGradient id="gb-satin-h" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9b3f49" />
          <stop offset=".45" stopColor="#d9868d" />
          <stop offset="1" stopColor="#a1444e" />
        </linearGradient>
        <linearGradient id="gb-loop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d7838a" />
          <stop offset=".5" stopColor="#b9545d" />
          <stop offset="1" stopColor="#8f3842" />
        </linearGradient>
        <pattern id="gb-dots" width="13" height="13" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.3" fill="#fff7f2" opacity=".75" />
          <circle cx="9.5" cy="9.5" r="1.3" fill="#fff7f2" opacity=".75" />
        </pattern>
        <linearGradient id="gb-lidshadow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a3536" stopOpacity=".32" />
          <stop offset="1" stopColor="#7a3536" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* body */}
      <path d="M40 150 H210 V285 H40 Z" fill="url(#gb-front)" />
      <path d="M40 150 H210 V285 H40 Z" fill="url(#gb-dots)" opacity=".55" />
      <path d="M210 150 L250 125 V260 L210 285 Z" fill="url(#gb-side)" />
      <path d="M210 150 L250 125 V260 L210 285 Z" fill="url(#gb-dots)" opacity=".3" />
      <path d="M210 150 V285" stroke="#fff" strokeOpacity=".45" strokeWidth="1" />
      <path d="M40 284.5 H210 L250 259.5" fill="none" stroke="#a7686a" strokeOpacity=".35" strokeWidth="1.2" />

      {/* ribbon bands on the body */}
      <g data-band-v>
        <rect x="114" y="150" width="22" height="135" fill="url(#gb-satin-v)" />
      </g>
      <g data-band-h>
        <path d="M226 140 L234 135 V270 L226 275 Z" fill="#a9474f" />
        <path d="M228.5 138.5 L231 137 V272 L228.5 273.5 Z" fill="#d08a90" opacity=".6" />
      </g>

      {/* lid */}
      <g data-lid>
        <rect x="34" y="172" width="180" height="14" fill="url(#gb-lidshadow)" />
        <path d="M34 146 L76 120 H256 L214 146 Z" fill="url(#gb-lidtop)" />
        <path d="M34 146 L76 120 H256 L214 146 Z" fill="url(#gb-dots)" opacity=".5" />
        <path d="M34 146 H214 V172 H34 Z" fill="url(#gb-lidfront)" />
        <path d="M34 146 H214 V172 H34 Z" fill="url(#gb-dots)" opacity=".5" />
        <path d="M214 146 L256 120 V146 L214 172 Z" fill="#d89894" />
        <path d="M34 146 H214 L256 120" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" />

        <g data-band-v>
          <path d="M114 146 H136 L178 120 H156 Z" fill="#c4656d" />
          <path d="M122 146 H128 L170 120 H164 Z" fill="#e7a5aa" opacity=".55" />
          <rect x="114" y="146" width="22" height="26" fill="url(#gb-satin-v)" />
        </g>
        <g data-band-h>
          <path d="M50.8 135.6 H230.8 L239.2 130.4 H59.2 Z" fill="url(#gb-satin-h)" />
          <path d="M230.8 135.6 L239.2 130.4 V156.4 L230.8 161.6 Z" fill="#a9474f" />
        </g>

        {/* the bow */}
        <g>
          <motion.path
            data-tail-l
            style={{ originX: 1, originY: 0 }}
            d="M146 132 C140 143 132 158 120 176 L127 181 L131 172 L136 178 C142 161 147 147 150 134 Z"
            fill="url(#gb-loop)"
          />
          <motion.path
            data-tail-r
            style={{ originX: 0, originY: 0 }}
            d="M147 132 C155 142 166 153 182 165 L178 172 L187 172 L186 180 C170 167 157 152 143 135 Z"
            fill="#a9474f"
          />
          <motion.g data-loop-l style={{ originX: 1, originY: 0.8 }}>
            <path d="M146 131 C118 92 84 101 97 124 C104 137 128 136 146 131 Z" fill="url(#gb-loop)" />
            <path d="M143 129 C124 108 104 108 106 120 C109 128 126 131 143 129 Z" fill="#8a333d" opacity=".55" />
            <path d="M136 117 C124 104 108 102 103 109" fill="none" stroke="#f2c0c3" strokeWidth="2" strokeLinecap="round" opacity=".7" />
          </motion.g>
          <motion.g data-loop-r style={{ originX: 0, originY: 0.8 }}>
            <path d="M146 131 C174 92 208 101 195 124 C188 137 164 136 146 131 Z" fill="url(#gb-loop)" />
            <path d="M149 129 C168 108 188 108 186 120 C183 128 166 131 149 129 Z" fill="#8a333d" opacity=".55" />
            <path d="M158 116 C170 104 186 103 190 110" fill="none" stroke="#f2c0c3" strokeWidth="2" strokeLinecap="round" opacity=".6" />
          </motion.g>
          <motion.g data-knot style={{ originX: 0.5, originY: 0.5 }}>
            <ellipse cx="146" cy="131" rx="10" ry="8" fill="#b14f58" />
            <ellipse cx="144" cy="128.5" rx="4.5" ry="2.6" fill="#e6a2a7" opacity=".7" />
          </motion.g>
        </g>
      </g>
    </svg>
  )
}
