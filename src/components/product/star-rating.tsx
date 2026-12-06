'use client'

import { cn } from '@/lib/utils'
import { Rating } from '@pishop/headless/rating'
import { FC } from 'react'
import { FaRegStar, FaStar, FaStarHalfAlt } from 'react-icons/fa'

type StarRatingProps = {
  rating?: number
  color?: string
  className?: string
}

/** Default-theme skin over the headless Rating primitive. */
export const StarRating: FC<StarRatingProps> = ({ rating = 4, className }) => (
  <Rating.Root
    value={rating}
    label={`${rating} / 5`}
    className={cn('flex items-center gap-1', className)}
  >
    <Rating.Stars>
      {({ state }) => {
        const Icon = state === 'full' ? FaStar : state === 'half' ? FaStarHalfAlt : FaRegStar
        return <Icon className="h-4 w-4" />
      }}
    </Rating.Stars>
  </Rating.Root>
)
