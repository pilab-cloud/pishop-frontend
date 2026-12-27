'use client'

import type { CheckoutStep } from '@/lib/checkout-state'
import { cn } from '@/lib/utils'
import { Check } from 'lucide-react'
import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'

interface CheckoutStepsProps {
  currentStep: CheckoutStep
  reachableStep: CheckoutStep
  onStepSelect: (step: CheckoutStep) => void
  disabled?: boolean
}

const STEPS: ReadonlyArray<{ step: CheckoutStep; labelKey: string }> = [
  { step: 1, labelKey: 'steps.information' },
  { step: 2, labelKey: 'steps.shipping' },
  { step: 3, labelKey: 'steps.payment' },
]

export const CheckoutSteps = ({
  currentStep,
  reachableStep,
  onStepSelect,
  disabled = false,
}: CheckoutStepsProps) => {
  const { t } = useTranslation('checkout')

  return (
    <nav
      aria-label={t('title')}
      className="sticky top-0 z-20 -mx-3 px-3 sm:mx-0 sm:px-0 bg-background/95 backdrop-blur-sm border-b border-border py-2.5 sm:py-3"
    >
      <ol className="flex items-center justify-between gap-1.5 sm:gap-3">
        {STEPS.map(({ step, labelKey }, index) => {
          const isCompleted = step < currentStep
          const isActive = step === currentStep
          const isClickable = !disabled && step <= reachableStep && !isActive

          return (
            <Fragment key={step}>
              <li className="min-w-0 shrink">
                <button
                  type="button"
                  disabled={!isClickable}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => {
                    if (isClickable) onStepSelect(step)
                  }}
                  className={cn(
                    'flex items-center gap-1.5 sm:gap-2 min-w-0 rounded-none py-1 pr-1 text-left transition-colors duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                    isClickable ? 'cursor-pointer hover:opacity-80' : 'cursor-default',
                  )}
                >
                  <span
                    className={cn(
                      'size-6 sm:size-7 shrink-0 rounded-full flex items-center justify-center text-xs font-heading font-bold transition-colors duration-150',
                      isCompleted && 'bg-cta text-cta-foreground',
                      isActive && 'bg-primary text-primary-foreground',
                      !isCompleted &&
                        !isActive &&
                        'bg-muted text-muted-foreground border border-border',
                    )}
                  >
                    {isCompleted ? <Check className="size-3.5" strokeWidth={3} /> : step}
                  </span>
                  <span
                    className={cn(
                      'text-xs sm:text-sm font-heading font-bold uppercase tracking-wide truncate',
                      isActive || isCompleted ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {t(labelKey)}
                  </span>
                </button>
              </li>
              {index < STEPS.length - 1 && (
                <li
                  aria-hidden="true"
                  className={cn(
                    'flex-1 h-px min-w-3 transition-colors duration-150',
                    isCompleted ? 'bg-cta' : 'bg-border',
                  )}
                />
              )}
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
