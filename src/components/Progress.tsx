import { motion } from 'framer-motion'
import { SCENES } from '../lib/scenes'
import { HEART_PATH } from './shapes'

export default function Progress({ step }: { step: number }) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-20 flex justify-center gap-2.5"
      style={{ top: 'max(14px, env(safe-area-inset-top))' }}
      role="progressbar"
      aria-label="Your little surprise"
      aria-valuemin={1}
      aria-valuemax={SCENES.length}
      aria-valuenow={step + 1}
    >
      {SCENES.map((name, i) => {
        const done = i < step
        const current = i === step
        return (
          <motion.svg
            key={name}
            viewBox="0 0 24 24"
            width={13}
            height={13}
            initial={false}
            animate={{ scale: current ? 1.25 : 1, opacity: done || current ? 1 : 0.55 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          >
            <motion.path
              d={HEART_PATH}
              strokeWidth={2}
              initial={false}
              animate={{
                fill: done || current ? '#b4545c' : 'rgba(180,84,92,0)',
                stroke: done || current ? '#b4545c' : '#c99a92',
              }}
              transition={{ duration: 0.6 }}
            />
          </motion.svg>
        )
      })}
    </div>
  )
}
