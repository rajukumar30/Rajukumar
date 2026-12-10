import type { Ref } from 'react'

type Variant = 'signature' | 'footer' | 'card'

/** Shared wordmark geometry; existing variant classes retain animations. */
export default function BrandParts({ brand, variant, dotRef }: {
  brand: string
  variant: Variant
  dotRef?: Ref<HTMLSpanElement>
}) {
  const word = brand.replace(/\.$/, '')
  const prefix = variant === 'footer' ? 'end-brand' : variant === 'card' ? 'card-brand' : 'signature'
  return (
    <>
      <span className={'brand-solid ' + prefix + '-by'} aria-hidden="true">{word.slice(0, 2)}</span>
      <span className={'brand-outline ' + prefix + '-name'} aria-hidden="true">{word.slice(2)}</span>
      <span className={'brand-dot ' + prefix + '-dot'} aria-hidden="true" ref={dotRef}>{variant === 'signature' && <b />}</span>
    </>
  )
}
