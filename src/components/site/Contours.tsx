/** Decorative topographic contour lines. Purely ornamental. */
export function Contours({ className = '', seed = 1 }: { className?: string; seed?: number }) {
  const rings = Array.from({ length: 9 }, (_, i) => {
    const r = 40 + i * 34
    const wob = (k: number) => Math.sin(seed * 1.7 + i * 0.9 + k) * (8 + i * 2)
    const pts = Array.from({ length: 12 }, (_, k) => {
      const a = (k / 12) * Math.PI * 2
      const rr = r + wob(k)
      return [300 + rr * Math.cos(a) * 1.35, 300 + rr * Math.sin(a)]
    })
    let d = ''
    pts.forEach(([x, y], k) => {
      const [nx, ny] = pts[(k + 1) % pts.length]
      const mx = (x + nx) / 2
      const my = (y + ny) / 2
      d += k === 0 ? `M${mx},${my}` : ''
      d += ` Q${nx},${ny} ${(nx + pts[(k + 2) % pts.length][0]) / 2},${(ny + pts[(k + 2) % pts.length][1]) / 2}`
    })
    return d + ' Z'
  })
  return (
    <svg viewBox="0 0 600 600" className={className} fill="none" aria-hidden>
      {rings.map((d, i) => (
        <path key={i} d={d} stroke="currentColor" strokeWidth={i % 4 === 0 ? 1.6 : 0.9} />
      ))}
    </svg>
  )
}
