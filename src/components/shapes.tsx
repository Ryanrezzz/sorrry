import type { SVGProps } from 'react'

/** A slightly lopsided, hand-drawn-feeling heart. */
export const HEART_PATH =
  'M12 20.6c-.4 0-.8-.2-1.2-.5C5.3 15.9 2.6 12.6 2.6 9.2 2.6 6.4 4.7 4.3 7.3 4.3c1.9 0 3.6 1.1 4.6 2.7 1-1.7 2.8-2.8 4.8-2.8 2.6 0 4.7 2.1 4.7 4.9 0 3.5-2.8 6.8-8.2 10.8-.4.3-.8.5-1.2.5Z'

export const SPARKLE_PATH =
  'M12 1c.6 5.6 3.4 9.4 10 11-6.6 1.6-9.4 5.4-10 11-.6-5.6-3.4-9.4-10-11 6.6-1.6 9.4-5.4 10-11Z'

export function Heart(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d={HEART_PATH} />
    </svg>
  )
}

export function Sparkle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d={SPARKLE_PATH} />
    </svg>
  )
}
