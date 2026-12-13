import { motion } from 'framer-motion'
import { Volume2, VolumeX } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { isMuted, setMuted, subscribeMuted } from '../lib/sound'

export default function SoundToggle() {
  const muted = useSyncExternalStore(subscribeMuted, isMuted)
  const Icon = muted ? VolumeX : Volume2

  return (
    <motion.button
      type="button"
      onClick={() => setMuted(!muted)}
      aria-label={muted ? 'Turn sound on' : 'Mute sound'}
      aria-pressed={muted}
      className="fixed z-30 grid h-9 w-9 cursor-pointer place-items-center rounded-full text-cocoa-soft outline-none focus-visible:ring-2 focus-visible:ring-rose"
      style={{
        top: 'max(6px, calc(env(safe-area-inset-top) - 8px))',
        right: 'max(8px, env(safe-area-inset-right))',
        background: 'rgba(251,246,239,.55)',
        boxShadow: '0 0 0 1px rgba(107,74,61,.12)',
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: muted ? 0.55 : 0.8 }}
      whileHover={{ opacity: 1 }}
      whileTap={{ scale: 0.9 }}
      transition={{ duration: 0.4 }}
    >
      <Icon size={17} strokeWidth={1.6} aria-hidden="true" />
    </motion.button>
  )
}
