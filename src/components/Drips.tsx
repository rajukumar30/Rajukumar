/** Static waveform with a smoothly increasing amplitude and continuous tangents. */
function wavePath(count: number) {
  const width = 1200
  const center = 30
  const frequency = 2 * Math.PI * count / width
  const amplitude = (x: number) => 1.5 + 25 * Math.pow(x / width, 1.4)
  const value = (x: number) => center + amplitude(x) * Math.sin(frequency * x)
  const slope = (x: number) =>
    (35 / width) * Math.pow(x / width, .4) * Math.sin(frequency * x) +
    amplitude(x) * frequency * Math.cos(frequency * x)
  const f = (n: number) => n.toFixed(3)
  const segments = count * 8
  const step = width / segments
  let path = 'M0 0H1200V' + f(value(width))
  // Cubic Hermite interpolation preserves the sine wave's exact endpoint tangents.
  for (let i = segments; i > 0; i--) {
    const x = i * step
    const next = (i - 1) * step
    path += ' C' + f(x - step / 3) + ' ' + f(value(x) - slope(x) * step / 3) +
      ' ' + f(next + step / 3) + ' ' + f(value(next) + slope(next) * step / 3) +
      ' ' + f(next) + ' ' + f(value(next))
  }
  return path + 'Z'
}

const COMPACT = wavePath(9)
const WIDE = wavePath(18)

export default function Drips() {
  return (
    <div className="drips" aria-hidden="true">
      <svg className="divider-compact" viewBox="0 0 1200 60" preserveAspectRatio="none" focusable="false"><path d={COMPACT} /></svg>
      <svg className="divider-wide" viewBox="0 0 1200 60" preserveAspectRatio="none" focusable="false"><path d={WIDE} /></svg>
    </div>
  )
}
