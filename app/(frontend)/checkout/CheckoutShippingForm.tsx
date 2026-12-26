'use client'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { FancyTitle } from '@/components/fancy-title'
import { Separator } from '@/components/ui/separator'
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useTranslation } from 'react-i18next'
import { formatCurrency } from '@/lib/formatCurrrency'
import type { FoxPostPoint } from '@/components/ui/foxpost-select-combobox'

// Dynamically import heavy components to reduce initial bundle size
const FloatingLabelInput = dynamic(
  () => import('@/components/ui/floating-label-input').then((mod) => mod.FloatingLabelInput),
  {
    loading: () => <div className="h-12 bg-muted animate-pulse" />,
  },
)
const FoxPostSelectCombobox = dynamic(
  () => import('@/components/ui/foxpost-select-combobox').then((mod) => mod.FoxPostSelectCombobox),
  {
    loading: () => <div className="h-12 bg-muted animate-pulse" />,
  },
)

interface ShippingAddress {
  address1: string
  address2?: string
  city: string
  province: string
  country: string
  zip: string
}

interface CheckoutFormData {
  shippingMethod: string
  shippingDestination?: string
  shippingAddress: ShippingAddress
  billingAddress: ShippingAddress
  invoiceSameAsShipping: boolean
  billingCompany: string
  billingTaxId: string
}

interface CheckoutShippingFormProps {
  formData: CheckoutFormData
  formErrors: Record<string, string>
  onInputChange: (field: string, value: string) => void
  onFoxPostSelect?: (point: FoxPostPoint | undefined) => void
  onAddressChange: (
    addressType: 'shippingAddress' | 'billingAddress',
    field: string,
    value: string,
  ) => void
  onBillingSameChange: (same: boolean) => void
  onBack: () => void
  onNext: () => void
}

export const CheckoutShippingForm = ({
  formData,
  formErrors,
  onInputChange,
  onFoxPostSelect,
  onAddressChange,
  onBillingSameChange,
  onBack,
  onNext,
}: CheckoutShippingFormProps) => {
  const { t } = useTranslation('checkout')
  const isParcelBox =
    formData.shippingMethod === 'foxpost' || formData.shippingMethod === 'dpd-pickup'
  const isHomeDelivery =
    formData.shippingMethod === 'dpd' || formData.shippingMethod === 'foxpost-home'
  const billingSameAsShipping = formData.invoiceSameAsShipping && !isParcelBox
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">
          <FancyTitle label={t('shipping.chooseMethod')} />
        </h3>
        <RadioGroup
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
          value={formData.shippingMethod}
          onValueChange={(value) => onInputChange('shippingMethod', value)}
        >
          <div className="space-y-3">
            <h4 className="font-medium text-sm text-muted-foreground">{t('shipping.parcelBox')}</h4>
            <div className="space-y-2">
              <label className="flex items-center space-x-3 p-4 border border-border cursor-pointer hover:bg-muted has-[[data-state=checked]]:border-foreground">
                <RadioGroupItem value="foxpost" />
                <div className="flex-1">
                  <div className="font-medium">{t('shipping.foxpostName')}</div>
                  <div className="text-sm text-muted-foreground">{t('shipping.foxpostDesc')}</div>
                  <div className="text-sm font-medium text-success">{t('shipping.free')}</div>
                </div>
              </label>
              <label className="flex items-center space-x-3 p-4 border border-border cursor-pointer hover:bg-muted has-[[data-state=checked]]:border-foreground">
                <RadioGroupItem value="dpd-pickup" />
                <div className="flex-1">
                  <div className="font-medium">{t('shipping.dpdPickupName')}</div>
                  <div className="text-sm text-muted-foreground">{t('shipping.dpdPickupDesc')}</div>
                  <div className="text-sm font-medium">{formatCurrency(1290, 'HUF')}</div>
                </div>
              </label>
            </div>
          </div>

          {/* Home Delivery Services */}
          <div className="space-y-3">
            <h4 className="font-medium text-sm text-muted-foreground">
              {t('shipping.homeDelivery')}
            </h4>
            <div className="space-y-2">
              <label className="flex items-center space-x-3 p-4 border border-border cursor-pointer hover:bg-muted has-[[data-state=checked]]:border-foreground">
                <RadioGroupItem value="dpd" />
                <div className="flex-1">
                  <div className="font-medium">{t('shipping.dpdName')}</div>
                  <div className="text-sm text-muted-foreground">{t('shipping.dpdDesc')}</div>
                  <div className="text-sm font-medium">{formatCurrency(1990, 'HUF')}</div>
                </div>
              </label>
              <label className="flex items-center space-x-3 p-4 border border-border cursor-pointer hover:bg-muted has-[[data-state=checked]]:border-foreground">
                <RadioGroupItem value="foxpost-home" />
                <div className="flex-1">
                  <div className="font-medium">{t('shipping.foxpostHomeName')}</div>
                  <div className="text-sm text-muted-foreground">{t('shipping.foxpostHomeDesc')}</div>
                  <div className="text-sm font-medium">{formatCurrency(1990, 'HUF')}</div>
                </div>
              </label>
            </div>
          </div>
        </RadioGroup>

        {/* Destination Selection for FoxPost */}
        {formData.shippingMethod === 'foxpost' && (
          <div className="space-y-3">
            <h4 className="font-medium">{t('shipping.selectFoxpost')}</h4>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground">
                {t('shipping.foxpostLocation')}
              </label>
              <FoxPostSelectCombobox
                value={formData.shippingDestination || ''}
                onChange={(value: string) => onInputChange('shippingDestination', value)}
                onPointSelect={onFoxPostSelect}
                placeholder={t('shipping.foxpostSearch')}
                className={formErrors.shippingDestination ? 'border-destructive' : ''}
              />
              {formErrors.shippingDestination && (
                <p className="text-sm text-destructive mt-1">{formErrors.shippingDestination}</p>
              )}
              <p className="text-sm text-muted-foreground">{t('shipping.foxpostHint')}</p>
            </div>
          </div>
        )}

        {/* Destination Selection for DPD Pickup */}
        {formData.shippingMethod === 'dpd-pickup' && (
          <div className="space-y-3">
            <h4 className="font-medium">{t('shipping.selectDpdPickup')}</h4>
            <div className="space-y-3">
              <div>
                <FloatingLabelInput
                  id="shippingDestination"
                  label={t('shipping.dpdPickupLocation')}
                  type="text"
                  value={formData.shippingDestination || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    onInputChange('shippingDestination', e.target.value)
                  }
                  placeholder={t('shipping.dpdPickupPlaceholder')}
                  required
                  className={formErrors.shippingDestination ? 'border-destructive' : ''}
                />
                {formErrors.shippingDestination && (
                  <p className="text-sm text-destructive mt-1">{formErrors.shippingDestination}</p>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <FloatingLabelInput
                    id="shippingCity"
                    label={t('shipping.city')}
                    type="text"
                    value={formData.shippingAddress.city}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      onAddressChange('shippingAddress', 'city', e.target.value)
                    }
                    placeholder={t('shipping.cityPh')}
                    required
                    className={formErrors.shippingCity ? 'border-destructive' : ''}
                  />
                  {formErrors.shippingCity && (
                    <p className="text-sm text-destructive mt-1">{formErrors.shippingCity}</p>
                  )}
                </div>
                <div>
                  <FloatingLabelInput
                    id="shippingZip"
                    label={t('shipping.zip')}
                    type="text"
                    value={formData.shippingAddress.zip}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      onAddressChange('shippingAddress', 'zip', e.target.value)
                    }
                    placeholder={t('shipping.zipPh')}
                    required
                    className={formErrors.shippingZip ? 'border-destructive' : ''}
                  />
                  {formErrors.shippingZip && (
                    <p className="text-sm text-destructive mt-1">{formErrors.shippingZip}</p>
                  )}
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{t('shipping.dpdPickupHint')}</p>
            </div>
          </div>
        )}

        {/* Shipping Address for Home Delivery */}
        {isHomeDelivery && (
          <div className="space-y-4">
            <Separator />
            <h4 className="text-lg font-semibold">{t('shipping.deliveryAddress')}</h4>
            <div className="space-y-4">
              <div>
                <FloatingLabelInput
                  id="shippingAddress1"
                  label={t('shipping.address1')}
                  type="text"
                  value={formData.shippingAddress.address1}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    onAddressChange('shippingAddress', 'address1', e.target.value)
                  }
                  placeholder={t('shipping.address1Ph')}
                  icon={<MapPin className="w-4 h-4" />}
                  required
                  className={formErrors.shippingAddress1 ? 'border-destructive' : ''}
                />
                {formErrors.shippingAddress1 && (
                  <p className="text-sm text-destructive mt-1">{formErrors.shippingAddress1}</p>
                )}
              </div>
              <FloatingLabelInput
                id="shippingAddress2"
                label={t('shipping.address2')}
                type="text"
                value={formData.shippingAddress.address2}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  onAddressChange('shippingAddress', 'address2', e.target.value)
                }
                placeholder={t('shipping.address2Ph')}
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <FloatingLabelInput
                    id="shippingCity"
                    label={t('shipping.city')}
                    type="text"
                    value={formData.shippingAddress.city}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      onAddressChange('shippingAddress', 'city', e.target.value)
                    }
                    placeholder={t('shipping.cityPh')}
                    required
                    className={formErrors.shippingCity ? 'border-destructive' : ''}
                  />
                  {formErrors.shippingCity && (
                    <p className="text-sm text-destructive mt-1">{formErrors.shippingCity}</p>
                  )}
                </div>
                <div>
                  <FloatingLabelInput
                    id="shippingProvince"
                    label={t('shipping.province')}
                    type="text"
                    value={formData.shippingAddress.province}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      onAddressChange('shippingAddress', 'province', e.target.value)
                    }
                    placeholder={t('shipping.provincePh')}
                    required
                    className={formErrors.shippingProvince ? 'border-destructive' : ''}
                  />
                  {formErrors.shippingProvince && (
                    <p className="text-sm text-destructive mt-1">{formErrors.shippingProvince}</p>
                  )}
                </div>
                <div>
                  <FloatingLabelInput
                    id="shippingZip"
                    label={t('shipping.zip')}
                    type="text"
                    value={formData.shippingAddress.zip}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      onAddressChange('shippingAddress', 'zip', e.target.value)
                    }
                    placeholder={t('shipping.zipPh')}
                    required
                    className={formErrors.shippingZip ? 'border-destructive' : ''}
                  />
                  {formErrors.shippingZip && (
                    <p className="text-sm text-destructive mt-1">{formErrors.shippingZip}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Invoicing / billing details */}
        <div className="space-y-4">
          <Separator />
          <h4 className="text-lg font-semibold">{t('shipping.invoicing')}</h4>

          {!isParcelBox && (
            <label className="flex items-center space-x-3 cursor-pointer">
              <Checkbox
                checked={formData.invoiceSameAsShipping}
                onCheckedChange={(checked) => onBillingSameChange(checked === true)}
              />
              <span className="text-sm">{t('shipping.sameBilling')}</span>
            </label>
          )}

          {isParcelBox && (
            <p className="text-sm text-muted-foreground">{t('shipping.billingHint')}</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FloatingLabelInput
              id="billingCompany"
              label={t('shipping.company')}
              type="text"
              value={formData.billingCompany}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                onInputChange('billingCompany', e.target.value)
              }
              placeholder={t('shipping.companyPh')}
            />
            <FloatingLabelInput
              id="billingTaxId"
              label={t('shipping.vat')}
              type="text"
              value={formData.billingTaxId}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                onInputChange('billingTaxId', e.target.value)
              }
              placeholder={t('shipping.vatPh')}
            />
          </div>

          {!billingSameAsShipping && (
            <div className="space-y-4">
              <div>
                <FloatingLabelInput
                  id="billingAddress1"
                  label={t('shipping.billing1')}
                  type="text"
                  value={formData.billingAddress.address1}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    onAddressChange('billingAddress', 'address1', e.target.value)
                  }
                  placeholder={t('shipping.address1Ph')}
                  icon={<MapPin className="w-4 h-4" />}
                  required
                  className={formErrors.billingAddress1 ? 'border-destructive' : ''}
                />
                {formErrors.billingAddress1 && (
                  <p className="text-sm text-destructive mt-1">{formErrors.billingAddress1}</p>
                )}
              </div>
              <FloatingLabelInput
                id="billingAddress2"
                label={t('shipping.billing2')}
                type="text"
                value={formData.billingAddress.address2}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  onAddressChange('billingAddress', 'address2', e.target.value)
                }
                placeholder={t('shipping.address2Ph')}
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <FloatingLabelInput
                    id="billingCity"
                    label={t('shipping.city')}
                    type="text"
                    value={formData.billingAddress.city}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      onAddressChange('billingAddress', 'city', e.target.value)
                    }
                    placeholder="Budapest"
                    required
                    className={formErrors.billingCity ? 'border-destructive' : ''}
                  />
                  {formErrors.billingCity && (
                    <p className="text-sm text-destructive mt-1">{formErrors.billingCity}</p>
                  )}
                </div>
                <FloatingLabelInput
                  id="billingProvince"
                  label={t('shipping.province')}
                  type="text"
                  value={formData.billingAddress.province}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    onAddressChange('billingAddress', 'province', e.target.value)
                  }
                  placeholder="Pest"
                />
                <div>
                  <FloatingLabelInput
                    id="billingZip"
                    label={t('shipping.zip')}
                    type="text"
                    value={formData.billingAddress.zip}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      onAddressChange('billingAddress', 'zip', e.target.value)
                    }
                    placeholder="1067"
                    required
                    className={formErrors.billingZip ? 'border-destructive' : ''}
                  />
                  {formErrors.billingZip && (
                    <p className="text-sm text-destructive mt-1">{formErrors.billingZip}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack} size="lg">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t('shipping.back')}
        </Button>
        <Button onClick={onNext} size="lg" className="min-w-[140px]">
          {t('shipping.next')}
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  )
}
