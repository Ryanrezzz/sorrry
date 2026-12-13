import { motion, useReducedMotion } from 'framer-motion'
import { Fragment, useEffect } from 'react'
import ChocolateBar from '../components/ChocolateBar'
import { sfx } from '../lib/sound'

const ease = [0.22, 1, 0.36, 1] as const

const PARAGRAPHS = [
  'I wish I could be there right now, hand you this chocolate, and make things a little better.',
  'I hope this little surprise brings a smile to your face.',
  'Sending you a big hug.\u00a0🫂',
]

// timeline (seconds)
const T_CARD = 0.6
const T_SORRY = 1.5
const SORRY_WRITE = 1.6
const T_BODY = T_SORRY + SORRY_WRITE + 1.1
const WORD_GAP = 0.085
const PARA_PAUSE = 0.7

export default function Apology() {
  const reduce = useReducedMotion()

  // stagger every word across the paragraphs, with a breath between them
  let t = T_BODY
  const paras = PARAGRAPHS.map((p) => {
    const words = p.split(' ').map((w) => {
      const at = t
      t += WORD_GAP
      return { w, at }
    })
    t += PARA_PAUSE
    return words
  })
  const tSign = t + 0.5

  // the pen scratching out "I'm really sorry", the underline, and a quiet chord at the sign-off
  useEffect(() => {
    const timers = [
      window.setTimeout(() => sfx.pen(SORRY_WRITE), T_SORRY * 1000),
      window.setTimeout(() => sfx.paper(0.45), (T_SORRY + SORRY_WRITE + 0.1) * 1000),
      window.setTimeout(() => sfx.close(), tSign * 1000),
    ]
    return () => timers.forEach(clearTimeout)
  }, [tSign])

  return (
    <div className="flex h-full w-full items-center justify-center overflow-y-auto px-4 py-14">
      <motion.article
        className="relative w-full max-w-[420px] rounded-[4px] px-[clamp(1.3rem,6vw,2.2rem)] pb-8 pt-10"
        style={{
          background:
            'radial-gradient(120% 80% at 80% 0%, rgba(255,255,255,.7), rgba(255,255,255,0) 60%),' +
            'radial-gradient(60% 40% at 10% 100%, rgba(226,190,170,.25), rgba(226,190,170,0) 70%),' +
            '#fdf8f1',
          boxShadow:
            '0 1px 0 rgba(255,255,255,.9) inset, 0 30px 60px -30px rgba(74,42,34,.45), 0 12px 24px -16px rgba(74,42,34,.3)',
        }}
        initial={{ opacity: 0, y: 30, rotate: 0 }}
        animate={{ opacity: 1, y: 0, rotate: -1.1 }}
        transition={{ duration: 1.4, delay: T_CARD, ease }}
      >
        {/* washi tape */}
        <div
          className="absolute -top-3 left-1/2 h-7 w-28 -translate-x-1/2 rotate-[2.5deg]"
          style={{
            background:
              'repeating-linear-gradient(90deg, rgba(231,175,168,.75) 0 7px, rgba(242,207,200,.75) 7px 14px)',
            clipPath: 'polygon(2% 0, 98% 4%, 100% 50%, 97% 100%, 1% 96%, 0 50%)',
            boxShadow: '0 1px 2px rgba(0,0,0,.06)',
          }}
          aria-hidden="true"
        />

        <h1 className="font-hand relative inline-block whitespace-nowrap text-[clamp(2.35rem,10.4vw,3.2rem)] font-semibold leading-none text-cocoa">
          <motion.span
            className="inline-block"
            initial={{ clipPath: 'inset(-20% 100% -20% 0)' }}
            animate={{ clipPath: 'inset(-20% -5% -20% 0)' }}
            transition={{ duration: reduce ? 0.01 : SORRY_WRITE, delay: T_SORRY, ease: [0.45, 0.05, 0.4, 1] }}
          >
            I&rsquo;m really sorry. <span className="text-[0.8em]">❤️</span>
          </motion.span>
          {/* hand-drawn underline */}
          <svg viewBox="0 0 300 18" preserveAspectRatio="none" className="absolute -bottom-3 left-0 h-3.5 w-[92%] overflow-visible" aria-hidden="true">
            <motion.path
              d="M3 11 C 60 4, 120 15, 180 8 S 270 6, 297 10"
              fill="none"
              stroke="#b4545c"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.8 }}
              transition={{ duration: 0.9, delay: T_SORRY + SORRY_WRITE + 0.1, ease: 'easeInOut' }}
            />
          </svg>
        </h1>

        <div className="font-hand mt-8 space-y-4 text-[clamp(1.32rem,5.6vw,1.55rem)] leading-[1.32] text-cocoa-soft">
          {paras.map((words, pi) => (
            <p key={pi}>
              {words.map(({ w, at }, wi) => (
                <Fragment key={wi}>
                  <motion.span
                    className="inline-block"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: reduce ? T_BODY : at, ease }}
                  >
                    {w}
                  </motion.span>
                  {wi < words.length - 1 && ' '}
                </Fragment>
              ))}
            </p>
          ))}
        </div>

        <motion.footer
          className="mt-8 flex items-end justify-between gap-3"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: reduce ? T_BODY + 0.4 : tSign, ease }}
        >
          <div className="w-11 shrink-0 -rotate-12 opacity-90" aria-hidden="true">
            <ChocolateBar wrapped={false} bitten instantBite className="w-full" />
          </div>
          <p className="font-hand max-w-[16rem] text-right text-[1.18rem] leading-snug text-rose">
            {'From someone who wishes they could be there right\u00a0now.\u00a0❤️'}
          </p>
        </motion.footer>
      </motion.article>
    </div>
  )
}
