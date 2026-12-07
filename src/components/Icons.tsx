import type { ReactNode } from 'react'

/** Technology glyphs shown in the "Core technologies" row. Keys match `about.tech[].icon` in site.json. */
export const techIcons: Record<string, ReactNode> = {
  java: (
    <>
      <path d="M14 28h30v10a12 12 0 0 1-12 12h-6a12 12 0 0 1-12-12z" />
      <path d="M44 31h4a6 6 0 0 1 0 12h-5" fill="none" stroke="#000" strokeWidth={4} strokeLinecap="round" />
      <path d="M10 56h40M24 8c-5 5 4 8-1 14M33 6c-5 5 4 8-1 14" fill="none" stroke="#000" strokeWidth={4} strokeLinecap="round" />
    </>
  ),
  spring: (
    <>
      <path d="M54 8C28 8 8 22 8 42c0 7 4 11 10 12 20-3 36-18 36-46z" />
      <path className="rds" d="M16 54C24 40 36 26 52 10" fill="none" strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  services: <polygon points="32,5 55,18 55,46 32,59 9,46 9,18" />,
  sql: (
    <>
      <path d="M10 16c0-5 10-9 22-9s22 4 22 9v32c0 5-10 9-22 9s-22-4-22-9z" />
      <path className="rds" d="M10 29c0 5 10 9 22 9s22-4 22-9M10 41c0 5 10 9 22 9s22-4 22-9" fill="none" strokeWidth={3} />
    </>
  ),
  kafka: (
    <>
      <path d="M14 32 50 14M14 32 50 50" stroke="#000" strokeWidth={4} />
      <circle cx="14" cy="32" r="9" />
      <circle cx="50" cy="14" r="7" />
      <circle cx="50" cy="50" r="7" />
    </>
  ),
  docker: (
    <>
      <rect x="8" y="26" width="12" height="11" rx="2" />
      <rect x="22" y="26" width="12" height="11" rx="2" />
      <rect x="36" y="26" width="12" height="11" rx="2" />
      <rect x="22" y="12" width="12" height="11" rx="2" />
      <rect x="36" y="12" width="12" height="11" rx="2" />
      <path d="M4 42h54c-1 11-12 17-27 17S6 53 4 42z" />
    </>
  ),
  react: (
    <>
      <g fill="none" stroke="#000" strokeWidth={3.2}>
        <ellipse cx="32" cy="32" rx="28" ry="10" />
        <ellipse cx="32" cy="32" rx="28" ry="10" transform="rotate(60 32 32)" />
        <ellipse cx="32" cy="32" rx="28" ry="10" transform="rotate(120 32 32)" />
      </g>
      <circle cx="32" cy="32" r="5" />
    </>
  ),
  nextjs: (
    <>
      <circle cx="32" cy="32" r="29" />
      <path d="M19 46V18L47 48M45 18V35" fill="none" stroke="var(--red)" strokeWidth={4.5} strokeLinecap="square" />
    </>
  ),
  typescript: (
    <>
      <rect x="4" y="4" width="56" height="56" rx="5" />
      <path d="M13 29H34M23.5 29V51M51 31C42 24 34 34 43 39L47 41C57 47 46 56 36 49" fill="none" stroke="var(--red)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
}

const Grid = () => (
  <g stroke="#ffffff12">
    <path d="M0 45H400M0 90H400M0 135H400M0 180H400M80 0V225M160 0V225M240 0V225M320 0V225" />
  </g>
)

const svgProps = {
  viewBox: '0 0 400 225',
  preserveAspectRatio: 'xMidYMid slice',
  'aria-hidden': true,
  fontFamily: 'Space Mono,monospace',
  fontSize: 11,
} as const

/** Illustrated header for each project card. Keys match `projects.items[].art` in site.json. */
export function ProjectArt({ name }: { name: string }) {
  switch (name) {
    case 'performance':
      return (
        <svg {...svgProps}>
          <Grid />
          <rect x="40" y="56" width="320" height="30" rx="8" fill="#4a4a4a" />
          <text x="52" y="76" fill="#ddd">BEFORE · 10+ HOURS</text>
          <rect className="rd" x="40" y="104" width="10" height="30" rx="4" />
          <text x="62" y="124" fill="#fff">AFTER · &lt; 1 SECOND</text>
          <g fill="#777">
            <rect x="40" y="158" width="150" height="4" rx="2" />
            <rect x="40" y="168" width="230" height="4" rx="2" />
            <rect x="40" y="178" width="110" height="4" rx="2" />
            <rect x="40" y="188" width="190" height="4" rx="2" />
          </g>
        </svg>
      )
    case 'invoice':
      return (
        <svg {...svgProps}>
          <Grid />
          <rect x="140" y="26" width="120" height="172" rx="10" fill="#262626" stroke="#666" />
          <rect x="156" y="44" width="56" height="7" rx="3" fill="#999" />
          <g fill="#555">
            <rect x="156" y="64" width="88" height="4" rx="2" />
            <rect x="156" y="76" width="88" height="4" rx="2" />
            <rect x="156" y="88" width="64" height="4" rx="2" />
            <rect x="156" y="108" width="88" height="4" rx="2" />
            <rect x="156" y="120" width="70" height="4" rx="2" />
          </g>
          <rect className="rd" x="156" y="160" width="88" height="22" rx="6" />
          <text x="170" y="175" fill="#fff">TOTAL ₹</text>
          <g className="rds" fill="none">
            <rect x="36" y="58" width="64" height="24" rx="12" />
            <rect x="300" y="100" width="64" height="24" rx="12" />
            <rect x="36" y="132" width="84" height="24" rx="12" />
          </g>
          <g fill="#fff">
            <text x="52" y="74">GST</text>
            <text x="316" y="116">TDS</text>
            <text x="48" y="148">ADVANCE</text>
          </g>
          <path d="M100 70h38M300 112h-38M120 144h18" stroke="#ffffff40" strokeDasharray="3 4" />
        </svg>
      )
    case 'migration':
      return (
        <svg {...svgProps}>
          <Grid />
          <rect x="50" y="62" width="110" height="110" rx="20" fill="#262626" stroke="#666" />
          <text x="105" y="132" fontSize={54} fontWeight={700} textAnchor="middle" fill="#999">11</text>
          <path d="M178 117h40m-9-9 9 9-9 9" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          <rect className="rd" x="240" y="62" width="110" height="110" rx="20" />
          <text x="295" y="132" fontSize={54} fontWeight={700} textAnchor="middle" fill="#fff">21</text>
          <text x="105" y="196" textAnchor="middle" fill="#888">JAVA</text>
          <text x="295" y="196" textAnchor="middle" fill="#888">JAVA</text>
        </svg>
      )
    default:
      return (
        <svg {...svgProps}>
          <Grid />
          <g stroke="#777" strokeWidth={2}>
            <path d="M200 112 200 38M200 112 288 84M200 112 262 178M200 112 138 178M200 112 112 84" />
          </g>
          <g fill="#262626" stroke="#888" strokeWidth={2}>
            <circle cx="200" cy="38" r="17" />
            <circle cx="288" cy="84" r="17" />
            <circle cx="262" cy="178" r="17" />
            <circle cx="138" cy="178" r="17" />
            <circle cx="112" cy="84" r="17" />
          </g>
          <circle className="rd" cx="200" cy="112" r="28" />
          <text x="200" y="116" textAnchor="middle" fill="#fff" fontSize={10}>KAFKA</text>
        </svg>
      )
  }
}
