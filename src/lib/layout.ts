import { useEffect, useState } from 'react'

/** Width of the chocolate bar when it sits centre stage (scenes 3–4). Shared so scene 2 can hand it off seamlessly. */
export function barWidth(vw: number, vh: number) {
  return Math.round(Math.max(150, Math.min(vw * 0.56, 250, (vh - 330) * 0.7)))
}

export function useBarWidth() {
  const [w, setW] = useState(() => barWidth(window.innerWidth, window.innerHeight))
  useEffect(() => {
    const onResize = () => setW(barWidth(window.innerWidth, window.innerHeight))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return w
}
