import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useCallback, useEffect, useState } from 'react'
import Background from './components/Background'
import Progress from './components/Progress'
import SoundToggle from './components/SoundToggle'
import Apology from './scenes/Apology'
import ChocolateStage from './scenes/ChocolateStage'
import Gift from './scenes/Gift'
import Opening from './scenes/Opening'
import { music } from './lib/music'
import { sceneIndex, type Scene } from './lib/scenes'

const ease = [0.22, 1, 0.36, 1] as const

export default function App() {
  // The only way forward is through each scene's own interaction — no routes, no skipping.
  const [scene, setScene] = useState<Scene>('opening')
  const advance = useCallback(
    (from: Scene, to: Scene) => setScene((current) => (current === from ? to : current)),
    [],
  )

  // the music turns a little softer and warmer for the final note
  useEffect(() => {
    if (scene === 'apology') music.tender()
  }, [scene])

  // scenes 3 + 4 share one stage so the chocolate stays put between them
  const key = scene === 'unwrap' || scene === 'bite' ? 'chocolate' : scene

  return (
    <MotionConfig reducedMotion="user">
      <main className="fixed inset-0 select-none overflow-hidden">
        <Background calm={scene === 'apology'} />
        <Progress step={sceneIndex(scene)} />
        <SoundToggle />

        <AnimatePresence>
          <motion.section
            key={key}
            className="absolute inset-0"
            // the chocolate is handed over from the gift scene in place, so that scene must not fade in
            initial={key === 'chocolate' ? { opacity: 1 } : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={
              key === 'gift'
                ? { opacity: 0, transition: { duration: 0.2 } }
                : { opacity: 0, scale: 1.015, transition: { duration: 0.9, ease } }
            }
            transition={{ duration: 1.1, ease }}
          >
            {key === 'opening' && <Opening onDone={() => advance('opening', 'gift')} />}
            {key === 'gift' && <Gift onDone={() => advance('gift', 'unwrap')} />}
            {key === 'chocolate' && (
              <ChocolateStage
                scene={scene === 'bite' ? 'bite' : 'unwrap'}
                onUnwrapped={() => advance('unwrap', 'bite')}
                onBitten={() => advance('bite', 'apology')}
              />
            )}
            {key === 'apology' && <Apology />}
          </motion.section>
        </AnimatePresence>
      </main>
    </MotionConfig>
  )
}
