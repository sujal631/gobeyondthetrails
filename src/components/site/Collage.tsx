import type { ReactNode } from 'react'
import { Img } from './Cards'
import { Leaf, Sun, Wave } from './Symbols'

/**
 * Assembled field-journal collage: a tilted rounded photo over a cream panel,
 * one flat symbol, one handwritten label. Use beside capability/story copy.
 */
export function Collage({
  photo,
  panel,
  note,
  photoId,
  flip = false,
  className = '',
}: {
  photo: unknown
  panel: ReactNode
  note?: ReactNode
  /** Which setting the photo comes from, for the Studio's on-page editor. */
  photoId?: string
  flip?: boolean
  className?: string
}) {
  return (
    // Phones: panel and photo stack (no overlap to collide). sm and up: the tilted collage.
    <div className={`relative mx-auto grid w-full max-w-[560px] gap-5 pb-4 sm:block sm:aspect-square sm:pb-0 ${className}`}>
      <div
        className={`collage-panel relative overflow-hidden rounded-[24px] bg-cream p-6 shadow-[0_10px_30px_rgb(64_72_35/0.10)] sm:absolute sm:top-[4%] sm:h-[64%] sm:w-[62%] ${
          flip ? 'rotate-[1deg] sm:left-[2%] sm:rotate-[3deg]' : 'rotate-[-1deg] sm:right-[2%] sm:rotate-[-3deg]'
        }`}
      >
        {panel}
      </div>
      <div
        data-photo={photoId}
        className={`collage-photo relative aspect-[4/5] w-[62%] overflow-hidden rounded-[24px] border-[6px] border-white shadow-[0_14px_34px_rgb(64_72_35/0.16)] sm:absolute sm:bottom-[6%] sm:aspect-auto sm:h-[50%] sm:w-[44%] ${
          flip ? 'justify-self-end rotate-[-3deg] sm:right-[2%] sm:rotate-[-4deg]' : 'rotate-[3deg] sm:left-[2%] sm:rotate-[4deg]'
        }`}
      >
        <Img media={photo} sizes="(min-width: 1024px) 340px, 60vw" />
      </div>
      <Sun className={`absolute h-16 w-16 text-ember ${flip ? 'left-[2%] bottom-[8%]' : 'right-[2%] bottom-[10%]'}`} />
      <Wave className={`absolute hidden h-10 w-16 text-violet sm:block ${flip ? 'right-[6%] top-0' : 'left-[8%] top-[2%]'}`} />
      <Leaf className={`absolute hidden h-9 w-9 text-moss sm:block ${flip ? 'left-[40%] top-[2%]' : 'right-[42%] bottom-0'}`} />
      {note && (
        <p
          className={`hand absolute bottom-[38%] rounded-md border-[1.5px] border-ink bg-card px-3 py-1 text-2xl sm:bottom-[54%] ${
            flip ? 'left-0 rotate-6 sm:left-auto sm:right-0' : 'right-0 -rotate-6 sm:left-0 sm:right-auto'
          }`}
        >
          {note}
        </p>
      )}
    </div>
  )
}
