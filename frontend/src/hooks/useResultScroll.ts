import { useEffect, useRef } from 'react'

export function useResultScroll(
  completedId: string | null,
) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!completedId) return

    const frame = requestAnimationFrame(() => {
      ref.current?.scrollIntoView({
        block: 'start',
        behavior: window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        ).matches ? 'instant' : 'smooth',
      })
    })

    return () => cancelAnimationFrame(frame)
  }, [completedId])

  return ref
}
