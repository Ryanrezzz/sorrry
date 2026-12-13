import { animate, motion, motionValue, useMotionTemplate, useTransform, type MotionValue } from 'framer-motion'
import { useEffect, useId, useMemo, useState, type CSSProperties } from 'react'
import { HEART_PATH } from './shapes'

type Props = {
  /** show the foil + paper sleeve at all */
  wrapped?: boolean
  /** slide the paper sleeve off */
  sleeveOff?: boolean
  /** 0 → foil intact, 1 → foil fully peeled away */
  peel?: MotionValue<number>
  /** take the bite out of the corner */
  bitten?: boolean
  /** skip the bite animation and just show it bitten */
  instantBite?: boolean
  className?: string
  style?: CSSProperties
}

// geometry of the bar (SVG user units)
const W = 204
const H = 292
const COLS = 3
const ROWS = 4
const M = 11
const GAP = 7
const CW = (W - M * 2 - GAP * (COLS - 1)) / COLS
const CH = (H - M * 2 - GAP * (ROWS - 1)) / ROWS

// the bite: one big scoop from the top-right corner, scalloped by "teeth"
const BITE_C = { x: 207, y: -8 }
const BITE_R = 52
const TEETH = [100, 117, 134, 151, 168].map((deg) => {
  const a = (deg * Math.PI) / 180
  return { cx: BITE_C.x + Math.cos(a) * BITE_R, cy: BITE_C.y + Math.sin(a) * BITE_R, r: 12.5 }
})

const crinkle = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='turbulence' baseFrequency='.05 .065' numOctaves='3' seed='11' result='t'/><feSpecularLighting in='t' surfaceScale='2.4' specularConstant='.9' specularExponent='28' lighting-color='#fff' result='s'><feDistantLight azimuth='235' elevation='38'/></feSpecularLighting><feComposite in='s' in2='SourceGraphic' operator='arithmetic' k1='0' k2='1' k3='0' k4='0'/></filter><rect width='100%' height='100%' fill='#000' filter='url(#f)'/></svg>`,
)}")`

const fallbackZero = motionValue(0)

const crimp =
  'repeating-linear-gradient(90deg, rgba(255,250,240,.55) 0 1.5px, rgba(120,78,48,.28) 1.5px 3.5px)'

export default function ChocolateBar({
  wrapped = true,
  sleeveOff = false,
  peel,
  bitten = false,
  instantBite = false,
  className = '',
  style,
}: Props) {
  const uid = useId().replace(/:/g, '')
  const id = (name: string) => `${name}-${uid}`

  // 0 → whole bar, 1 → bite fully taken
  const [biteT, setBiteT] = useState(bitten && instantBite ? 1 : 0)
  useEffect(() => {
    if (!bitten) return setBiteT(0)
    if (instantBite) return setBiteT(1)
    const controls = animate(0, 1, { duration: 0.24, ease: [0.3, 0.9, 0.4, 1], onUpdate: setBiteT })
    return () => controls.stop()
  }, [bitten, instantBite])
  const maskId = `${id('bite')}-${Math.round(biteT * 24)}`

  const cells = useMemo(
    () =>
      Array.from({ length: COLS * ROWS }, (_, i) => {
        const c = i % COLS
        const r = Math.floor(i / COLS)
        return { x: M + c * (CW + GAP), y: M + r * (CH + GAP) }
      }),
    [],
  )

  return (
    <div className={`relative ${className}`} style={{ aspectRatio: '210 / 300', containerType: 'inline-size', ...style }}>
      {/* soft contact shadow */}
      <div
        className="absolute left-[6%] right-[2%] -bottom-[7%] h-[12%] rounded-[50%]"
        style={{ background: 'radial-gradient(closest-side, rgba(58,30,22,.34), rgba(58,30,22,0))' }}
      />

      <svg viewBox="0 0 210 300" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={id('base')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5e3628" />
            <stop offset="1" stopColor="#3c2118" />
          </linearGradient>
          <linearGradient id={id('face')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#74452f" />
            <stop offset=".55" stopColor="#5a3324" />
            <stop offset="1" stopColor="#4a291d" />
          </linearGradient>
          <linearGradient id={id('bevel')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9a6449" />
            <stop offset="1" stopColor="#5f3727" />
          </linearGradient>
          <linearGradient id={id('gloss')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".42" stopColor="#fff" stopOpacity=".2" />
            <stop offset=".5" stopColor="#fff" stopOpacity=".05" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={id('edge')} cx={BITE_C.x} cy={BITE_C.y} r={BITE_R + 16} gradientUnits="userSpaceOnUse">
            <stop offset=".6" stopColor="#8a5540" />
            <stop offset="1" stopColor="#5d3526" />
          </radialGradient>
          <clipPath id={id('shape')}>
            <rect x="0" y="0" width={W} height={H} rx="12" />
            <rect x="5" y="7" width={W + 1} height={H + 1} rx="13" />
          </clipPath>
          {/* a fresh mask id per step: WebKit does not repaint masks whose contents animate in place */}
          <mask id={maskId} maskUnits="userSpaceOnUse" x="-20" y="-20" width="260" height="340">
            <rect x="-20" y="-20" width="260" height="340" fill="#fff" />
            <circle cx={BITE_C.x} cy={BITE_C.y} r={BITE_R * biteT} fill="#000" />
            {TEETH.map((t, i) => (
              <circle key={i} cx={t.cx} cy={t.cy} r={t.r * biteT} fill="#000" />
            ))}
          </mask>
        </defs>

        <g mask={`url(#${maskId})`}>
          {/* thickness of the slab */}
          <rect x="5" y="7" width={W + 1} height={H + 1} rx="13" fill="#28140d" />
          <rect x="0" y="0" width={W} height={H} rx="12" fill={`url(#${id('base')})`} />

          {cells.map(({ x, y }, i) => (
            <g key={i}>
              <rect x={x - 1.5} y={y - 1.5} width={CW + 3} height={CH + 3} rx="5" fill="#2a150e" opacity=".75" />
              <rect x={x} y={y} width={CW} height={CH} rx="4" fill={`url(#${id('bevel')})`} />
              <rect x={x + 2.6} y={y + 2.6} width={CW - 2.6} height={CH - 2.6} rx="4" fill="#2e1911" />
              <rect x={x + 4} y={y + 4} width={CW - 8} height={CH - 8} rx="3" fill={`url(#${id('face')})`} />
              <g transform={`translate(${x + CW / 2 - 8} ${y + CH / 2 - 8}) scale(.67)`}>
                <path d={HEART_PATH} fill="none" stroke="#2c170f" strokeWidth="2.2" transform="translate(.9 1.1)" />
                <path d={HEART_PATH} fill="none" stroke="#a06a4f" strokeWidth="1.6" opacity=".75" />
              </g>
            </g>
          ))}

          {/* gloss + top edge highlight */}
          <g clipPath={`url(#${id('shape')})`}>
            <path d={`M-10 -10 L${W * 0.78} -10 L-10 ${H * 0.62} Z`} fill={`url(#${id('gloss')})`} />
            <rect x="8" y="1.2" width={W - 16} height="1.6" rx=".8" fill="#fff" opacity=".18" />
            {/* the broken edge where the bite was taken */}
            {biteT > 0 && (
              <g>
                <circle cx={BITE_C.x} cy={BITE_C.y} r={(BITE_R + 4) * biteT} fill={`url(#${id('edge')})`} />
                {TEETH.map((t, i) => (
                  <circle key={i} cx={t.cx} cy={t.cy} r={(t.r + 3.6) * biteT} fill="#8a5540" />
                ))}
              </g>
            )}
          </g>
        </g>
      </svg>

      {wrapped && <Foil peel={peel} />}
      {wrapped && <Sleeve off={sleeveOff} />}
    </div>
  )
}

function Foil({ peel }: { peel?: MotionValue<number> }) {
  // A fallback value so the hooks below always have something to read.
  const p = useTransform(peel ?? fallbackZero, (v) => Math.min(1, Math.max(0, v)))
  const pct = useTransform(p, (v) => v * 100)
  const clip = useMotionTemplate`inset(${pct}% 0% 0% 0% round 3%)`
  const rollTop = useTransform(p, (v) => `${v * 100}%`)
  const rollHeight = useTransform(p, [0, 0.12, 0.85, 1], ['2%', '7%', '9%', '6%'])
  const rollOpacity = useTransform(p, [0, 0.02, 0.9, 1], [0, 1, 1, 0])

  return (
    <div className="pointer-events-none absolute" style={{ inset: '-1.2% -1.6% -1.6% -1.6%' }}>
      <motion.div
        className="absolute inset-0 overflow-hidden"
        style={{
          clipPath: clip,
          WebkitClipPath: clip,
          borderRadius: '3%',
          backgroundImage: `${crinkle}, linear-gradient(104deg, #c4927a 0%, #f7e3d3 8%, #b98066 16%, #ecc6b2 25%, #fff4ea 30%, #c48d74 39%, #efcdb9 50%, #a96f58 59%, #f5dccd 68%, #c99a84 78%, #fdf0e6 87%, #b47d65 100%)`,
          backgroundSize: '180px 180px, 100% 100%',
          backgroundBlendMode: 'screen, normal',
          boxShadow: 'inset 0 0 0 1px rgba(120,80,50,.25), inset -6px 0 12px rgba(90,55,35,.22)',
        }}
      >
        <div className="absolute inset-x-0 top-0 h-[6%]" style={{ background: crimp, opacity: 0.9 }} />
        <div className="absolute inset-x-0 bottom-0 h-[6%]" style={{ background: crimp, opacity: 0.9 }} />
      </motion.div>

      {/* the curl of foil rolling down as it peels */}
      <motion.div
        className="absolute -left-[2%] -right-[2%]"
        style={{
          top: rollTop,
          height: rollHeight,
          y: '-50%',
          opacity: rollOpacity,
          borderRadius: '40% / 50%',
          background:
            'linear-gradient(180deg, #7b5940 0%, #c9a183 22%, #fff4e4 46%, #f1d6ba 60%, #a77e5f 86%, #6e4f39 100%)',
          boxShadow: '0 -7px 12px -4px rgba(40,20,10,.45), 0 4px 6px -3px rgba(60,35,20,.35)',
        }}
      />
    </div>
  )
}

function Sleeve({ off }: { off: boolean }) {
  return (
    <motion.div
      className="pointer-events-none absolute flex flex-col items-center justify-center overflow-hidden text-center"
      style={{
        top: '25%',
        bottom: '19%',
        left: '-3.2%',
        right: '-3.2%',
        borderRadius: '2.5%',
        background:
          'linear-gradient(90deg, rgba(122,52,52,.22) 0%, rgba(255,255,255,0) 9%, rgba(255,255,255,.18) 38%, rgba(255,255,255,0) 64%, rgba(122,52,52,.24) 100%),' +
          'repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0 2px, rgba(255,255,255,0) 2px 5px),' +
          '#f1c2bb',
        boxShadow: '0 4px 10px -4px rgba(70,30,25,.45), 0 -3px 8px -5px rgba(70,30,25,.35)',
        color: '#4b2a22',
      }}
      initial={false}
      animate={off ? { y: '150%', rotate: 9, x: '6%', opacity: 0 } : { y: '0%', rotate: 0, x: '0%', opacity: 1 }}
      transition={{ duration: 1.05, ease: [0.55, 0, 0.45, 1] }}
    >
      {/* thin stationery frame */}
      <div className="absolute inset-[5%] rounded-[2px] border border-[rgba(180,84,92,.45)]" />
      <div className="absolute inset-[7%] rounded-[2px] border border-[rgba(180,84,92,.2)]" />

      <span className="serif-soft uppercase" style={{ fontSize: '4.2cqw', letterSpacing: '.28em', opacity: 0.75 }}>
        nº 01 · small batch
      </span>
      <span className="serif-soft italic leading-[.95]" style={{ fontSize: '11.5cqw', marginTop: '3cqw' }}>
        a little
        <br />
        chocolate
      </span>
      <span className="font-hand text-rose" style={{ fontSize: '12.5cqw', lineHeight: 1, marginTop: '1.5cqw' }}>
        for you
      </span>
      <svg viewBox="0 0 24 24" style={{ width: '6cqw', marginTop: '2.5cqw', fill: '#b4545c' }} aria-hidden="true">
        <path d={HEART_PATH} />
      </svg>
      <span className="serif-soft uppercase" style={{ fontSize: '3.8cqw', letterSpacing: '.22em', marginTop: '2.5cqw', opacity: 0.7 }}>
        milk · 100% love
      </span>
    </motion.div>
  )
}
