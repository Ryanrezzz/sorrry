import { motion } from 'framer-motion'
import { useMemo, type CSSProperties } from 'react'
import { range, seeded } from '../lib/random'
import { Heart, Sparkle } from './shapes'

type Props = { calm: boolean }

type Vars = CSSProperties & Record<`--${string}`, string | number>

/**
 * The paper-and-blush backdrop shared by every scene.
 * Everything ambient is plain CSS keyframes on transform/opacity, so it stays cheap on phones.
 */
export default function Background({ calm }: Props) {
  const { stars, motes, hearts } = useMemo(() => {
    const r = seeded(14)
    return {
      stars: Array.from({ length: 16 }, () => ({
        left: range(r, 3, 97),
        top: range(r, 3, 70),
        size: range(r, 6, 13),
        d: range(r, 3, 6.5),
        delay: -range(r, 0, 6),
        gold: r() > 0.45,
      })),
      motes: Array.from({ length: 14 }, () => ({
        left: range(r, 0, 100),
        top: range(r, 45, 100),
        size: range(r, 2, 4.5),
        d: range(r, 12, 22),
        delay: -range(r, 0, 22),
        dx: range(r, -40, 40),
        o: range(r, 0.35, 0.7),
      })),
      hearts: Array.from({ length: 7 }, () => ({
        left: range(r, 4, 94),
        size: range(r, 10, 20),
        d: range(r, 16, 26),
        delay: -range(r, 0, 26),
        dx: range(r, -24, 24),
        rot: range(r, -14, 14),
        o: range(r, 0.18, 0.38),
      })),
    }
  }, [])

  return (
    <div className="grain pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {/* warm paper base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 70% at 85% 0%, #f7d9d2 0%, rgba(247,217,210,0) 60%),' +
            'radial-gradient(90% 60% at 0% 100%, #f3d3c4 0%, rgba(243,211,196,0) 65%),' +
            'radial-gradient(70% 45% at 8% 8%, rgba(217,201,204,.55) 0%, rgba(217,201,204,0) 70%),' +
            'linear-gradient(172deg, #fbf5ee 0%, #f7e8df 48%, #f1d6cd 100%)',
        }}
      />

      {/* the quieter, candle-lit mood for the last scene */}
      <motion.div
        className="absolute inset-0"
        initial={false}
        animate={{ opacity: calm ? 1 : 0 }}
        transition={{ duration: 2.4, ease: 'easeInOut' }}
        style={{
          background:
            'radial-gradient(75% 55% at 50% 42%, rgba(255,246,234,.95) 0%, rgba(255,246,234,0) 70%),' +
            'radial-gradient(140% 100% at 50% 50%, rgba(0,0,0,0) 55%, rgba(74,42,34,.16) 100%),' +
            'linear-gradient(180deg, #efdfd6 0%, #ead2c9 55%, #e2c2b9 100%)',
        }}
      />

      {stars.map((s, i) => (
        <Sparkle
          key={`s${i}`}
          className="anim-twinkle absolute"
          style={
            {
              left: `${s.left}%`,
              top: `${s.top}%`,
              width: s.size,
              height: s.size,
              fill: s.gold ? '#d4ad72' : '#fffaf3',
              '--d': `${s.d}s`,
              '--delay': `${s.delay}s`,
            } as Vars
          }
        />
      ))}

      {motes.map((m, i) => (
        <span
          key={`m${i}`}
          className="anim-drift absolute rounded-full"
          style={
            {
              left: `${m.left}%`,
              top: `${m.top}%`,
              width: m.size,
              height: m.size,
              background: 'radial-gradient(circle, #fff8ec 0%, rgba(232,196,150,.8) 60%, rgba(232,196,150,0) 100%)',
              '--d': `${m.d}s`,
              '--delay': `${m.delay}s`,
              '--dx': `${m.dx}px`,
              '--o': m.o,
            } as Vars
          }
        />
      ))}

      <motion.div
        className="absolute inset-0"
        initial={false}
        animate={{ opacity: calm ? 0.45 : 1 }}
        transition={{ duration: 2 }}
      >
        {hearts.map((h, i) => (
          <Heart
            key={`h${i}`}
            className="anim-rise-heart absolute"
            style={
              {
                left: `${h.left}%`,
                top: '104%',
                width: h.size,
                height: h.size,
                fill: i % 3 === 0 ? '#c9767a' : '#e3a29f',
                '--d': `${h.d}s`,
                '--delay': `${h.delay}s`,
                '--dx': `${h.dx}px`,
                '--r': `${h.rot}deg`,
                '--o': h.o,
              } as Vars
            }
          />
        ))}
      </motion.div>
    </div>
  )
}
