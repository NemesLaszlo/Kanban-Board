/** Round values from 0 to at least `max`, three to five of them. Counts are whole numbers. */
export function ticks(max: number): number[] {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(max, 1)))
  const steps = [0.1, 0.2, 0.5, 1, 2, 5].map((factor) => factor * magnitude).filter((step) => step >= 1)
  const step = steps.find((candidate) => max / candidate <= 4) ?? magnitude * 5
  return Array.from({ length: Math.max(1, Math.ceil(max / step)) + 1 }, (_, i) => i * step)
}
