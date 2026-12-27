import Image from 'next/image'
import { hotDealsData } from './data'

interface ThumbnailCarouselProps {
  currentDealIndex: number
  onSelectDeal: (index: number) => void
}

export const ThumbnailCarousel = ({ currentDealIndex, onSelectDeal }: ThumbnailCarouselProps) => {
  return (
    <div className="flex flex-row items-center justify-center gap-3 sm:flex-col">
      {hotDealsData.map((deal, i) => (
        <button
          type="button"
          key={i}
          onClick={() => onSelectDeal(i)}
          aria-label={`View ${deal.title}`}
          aria-current={i === currentDealIndex}
          className={`h-[64px] w-[64px] cursor-pointer rounded-sm bg-white shadow-popover transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-[70px] sm:w-[70px] ${
            i === currentDealIndex ? 'scale-105 ring-2 ring-primary' : 'hover:scale-105'
          }`}
        >
          <Image
            src={deal.image}
            alt={`View ${deal.title}`}
            width={70}
            height={70}
            className="h-full w-full object-contain p-1"
          />
        </button>
      ))}
    </div>
  )
}
