import { motion, type HTMLMotionProps } from 'framer-motion'
import { sfx } from '../lib/sound'

/** The one button style used throughout: a cocoa pill with a soft lift on hover/press. */
export default function SoftButton({ children, className = '', onClick, ...rest }: HTMLMotionProps<'button'>) {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -2, boxShadow: '0 16px 30px -14px rgba(58,35,29,.6), inset 0 1px 0 rgba(255,255,255,.14)' }}
      whileTap={{ scale: 0.95, y: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      className={
        'serif-soft relative cursor-pointer rounded-full bg-cocoa px-8 py-3.5 text-[1.08rem] italic tracking-[0.01em] text-paper-light ' +
        'outline-none focus-visible:ring-2 focus-visible:ring-rose focus-visible:ring-offset-4 focus-visible:ring-offset-paper ' +
        'disabled:cursor-default ' +
        className
      }
      style={{ boxShadow: '0 10px 24px -12px rgba(58,35,29,.55), inset 0 1px 0 rgba(255,255,255,.12)' }}
      {...rest}
      onClick={(e) => {
        if (rest.disabled) return
        sfx.tap()
        onClick?.(e)
      }}
    >
      {children}
    </motion.button>
  )
}
