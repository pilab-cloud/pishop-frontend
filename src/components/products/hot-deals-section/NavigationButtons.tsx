import { ChevronDown, ChevronUp } from 'lucide-react'

interface NavigationButtonsProps {
  onPrev: () => void
  onNext: () => void
}

export const NavigationButtons = ({ onPrev, onNext }: NavigationButtonsProps) => {
  return (
    <div className="flex items-center gap-3 pt-2">
      <button
        type="button"
        onClick={onPrev}
        aria-label="Previous deal"
        className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-popover transition-colors duration-200 hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-dana-dark"
      >
        <ChevronUp className="size-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onNext}
        aria-label="Next deal"
        className="flex size-11 items-center justify-center rounded-full bg-white text-foreground shadow-popover transition-colors duration-200 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-dana-dark"
      >
        <ChevronDown className="size-5" aria-hidden="true" />
      </button>
    </div>
  )
}
