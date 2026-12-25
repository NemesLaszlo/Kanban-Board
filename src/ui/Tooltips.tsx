import { useEffect, useRef } from 'react'

const DELAY = 400

/**
 * Shows the text of `data-tip` next to the element under the mouse, or the one that the keyboard went to. One element for
 * the whole app. It is only for the eyes: an element without a visible name has an `aria-label` as well.
 */
export function Tooltips() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const tip = ref.current!
    let timer = 0
    let target: HTMLElement | null = null

    const hide = () => {
      clearTimeout(timer)
      target = null
      if (tip.matches(':popover-open')) tip.hidePopover()
    }
    const show = () => {
      if (!target?.isConnected) return
      tip.textContent = target.dataset.tip!
      tip.showPopover()
      const box = target.getBoundingClientRect()
      const { clientWidth, clientHeight } = document.documentElement
      const left = Math.min(clientWidth - tip.offsetWidth - 6, Math.max(6, box.left + (box.width - tip.offsetWidth) / 2))
      const fits = box.bottom + tip.offsetHeight + 10 < clientHeight
      tip.style.left = `${left}px`
      tip.style.top = `${fits ? box.bottom + 6 : box.top - tip.offsetHeight - 6}px`
    }
    const plan = (element: Element) => {
      const next = element.closest<HTMLElement>('[data-tip]')
      if (next === target) return
      hide()
      if (!next) return
      target = next
      timer = window.setTimeout(show, DELAY)
    }

    const listeners = new AbortController()
    const options = { capture: true, signal: listeners.signal }
    document.addEventListener('pointerover', (event) => {
      if (event.pointerType === 'mouse') plan(event.target as Element)
    }, options)
    document.addEventListener('focusin', (event) => {
      const element = event.target as Element
      if (element.matches('[data-tip]:focus-visible')) plan(element)
    }, options)
    for (const name of ['pointerdown', 'keydown', 'focusout', 'scroll']) document.addEventListener(name, hide, options)
    document.documentElement.addEventListener('pointerleave', hide, { signal: listeners.signal })
    for (const name of ['hashchange', 'resize']) window.addEventListener(name, hide, options)
    return () => {
      listeners.abort()
      hide()
    }
  }, [])

  return (
    <div
      ref={ref} popover="manual" aria-hidden
      className="pointer-events-none fixed inset-auto m-0 max-w-64 rounded-md bg-ink px-2 py-1 text-xs [overflow-wrap:anywhere] text-surface shadow-md"
    />
  )
}
