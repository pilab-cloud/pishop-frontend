'use client'

import { Button } from '@/components/ui/button'
import { ArrowRight } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useTranslation } from 'react-i18next'

// Dynamically import heavy components to reduce initial bundle size
const FloatingLabelInput = dynamic(
  () => import('@/components/ui/floating-label-input').then((mod) => mod.FloatingLabelInput),
  {
    loading: () => <div className="h-12 bg-muted animate-pulse" />,
  },
)

interface CheckoutFormData {
  email: string
  firstName: string
  lastName: string
  phone: string
}

interface CheckoutInformationFormProps {
  formData: CheckoutFormData
  formErrors: Record<string, string>
  onInputChange: (field: string, value: string) => void
  onNext: () => void
}

export const CheckoutInformationForm = ({
  formData,
  formErrors,
  onInputChange,
  onNext,
}: CheckoutInformationFormProps) => {
  const { t } = useTranslation('checkout')
  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
        <div>
          <FloatingLabelInput
            id="firstName"
            label={t('info.firstName')}
            type="text"
            value={formData.firstName}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              onInputChange('firstName', e.target.value)
            }
            placeholder="John"
            required
            className={formErrors.firstName ? 'border-destructive' : ''}
          />
          {formErrors.firstName && (
            <p className="text-sm text-destructive mt-1">{formErrors.firstName}</p>
          )}
        </div>
        <div>
          <FloatingLabelInput
            id="lastName"
            label={t('info.lastName')}
            type="text"
            value={formData.lastName}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              onInputChange('lastName', e.target.value)
            }
            placeholder="Doe"
            required
            className={formErrors.lastName ? 'border-destructive' : ''}
          />
          {formErrors.lastName && (
            <p className="text-sm text-destructive mt-1">{formErrors.lastName}</p>
          )}
        </div>
      </div>
      <div>
        <FloatingLabelInput
          id="email"
          label={t('info.email')}
          type="email"
          value={formData.email}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            onInputChange('email', e.target.value)
          }
          placeholder="john@example.com"
          required
          className={formErrors.email ? 'border-destructive' : ''}
        />
        {formErrors.email && <p className="text-sm text-destructive mt-1">{formErrors.email}</p>}
      </div>
      <FloatingLabelInput
        id="phone"
        label={t('info.phone')}
        type="tel"
        value={formData.phone}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          onInputChange('phone', e.target.value)
        }
        placeholder="+36 30 123 4567"
      />

      <div className="flex justify-end pt-2 sm:pt-4">
        <Button
          type="button"
          onClick={onNext}
          className="w-full sm:w-auto h-11 px-6 whitespace-normal text-center"
        >
          <span>{t('info.continue')}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </Button>
      </div>
    </div>
  )
}
