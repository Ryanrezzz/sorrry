import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { range, seeded } from '../lib/random'
import { HEART_PATH, SPARKLE_PATH } from './shapes'

type Props = {
  /** change the seed to fire a fresh burst */
  seed: number
  count?: number
  /** px radius the pieces travel */
  spread?: number
  hearts?: boolean
  sparkles?: boolean
  /** extra upward drift, px */
  lift?: number
  delay?: number
  className?: string
}

/** A one-shot puff of tiny hearts and sparkles from the centre of its box. */
export default function Burst({
  seed,
  count = 14,
  spread = 130,
  hearts = true,
  sparkles = true,
  lift = 40,
  delay = 0,
  className = '',
}: Props) {
  const pieces = useMemo(() => {
    const r = seeded(seed * 97 + 3)
    const kinds = [hearts && 'heart', sparkles && 'sparkle'].filter(Boolean) as ('heart' | 'sparkle')[]
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + range(r, -0.3, 0.3)
      const dist = range(r, spread * 0.45, spread)
      return {
        kind: kinds[i % kinds.length],
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist * 0.8 - lift,
        size: range(r, 9, 17),
        rot: range(r, -50, 50),
        d: range(r, 1.1, 1.7),
        delay: delay + range(r, 0, 0.18),
        color: ['#b4545c', '#d98c8c', '#e7afa8', '#d4ad72'][Math.floor(r() * 4)],
      }
    })
  }, [seed, count, spread, hearts, sparkles, lift, delay])

  return (
    <div className={`pointer-events-none absolute left-1/2 top-1/2 h-0 w-0 ${className}`} aria-hidden="true">
      {pieces.map((p, i) => (
        <motion.svg
          key={`${seed}-${i}`}
          viewBox="0 0 24 24"
          width={p.size}
          height={p.size}
          className="absolute"
          style={{ left: -p.size / 2, top: -p.size / 2, fill: p.kind === 'sparkle' ? '#d9b57c' : p.color }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 0, rotate: 0 }}
          animate={{
            x: p.x,
            y: [0, p.y, p.y - 26],
            scale: [0, 1.15, 0.8],
            opacity: [0, 1, 0],
            rotate: p.rot,
          }}
          transition={{ duration: p.d, delay: p.delay, ease: [0.16, 1, 0.3, 1], times: [0, 0.45, 1] }}
        >
          <path d={p.kind === 'heart' ? HEART_PATH : SPARKLE_PATH} />
        </motion.svg>
      ))}
    </div>
  )
}
