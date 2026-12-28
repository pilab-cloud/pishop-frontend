'use client'

import { useMemo, useState } from 'react'
import {
  Building2,
  Check,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Star,
  Trash2,
  Truck,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { FancyTitle } from '@/components/fancy-title'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { filterAddressesByKind } from '@/lib/addresses-helpers'
import type {
  AuthUser,
  SavedAddress,
  SavedAddressInput,
  SavedAddressType,
} from '@/lib/client/types'
import { useAddressesStore } from '@/store/addresses-store'

interface AddressFormState {
  type: SavedAddressType
  isDefault: boolean
  firstName: string
  lastName: string
  company: string
  taxId: string
  address1: string
  address2: string
  city: string
  province: string
  country: string
  zip: string
  phone: string
}

function emptyForm(type: SavedAddressType, user: AuthUser | null): AddressFormState {
  return {
    type,
    isDefault: false,
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    company: '',
    taxId: '',
    address1: '',
    address2: '',
    city: '',
    province: '',
    country: 'HU',
    zip: '',
    phone: '',
  }
}

function fromSavedAddress(addr: SavedAddress): AddressFormState {
  return {
    type: addr.type,
    isDefault: addr.isDefault,
    firstName: addr.firstName || '',
    lastName: addr.lastName || '',
    company: addr.company || '',
    taxId: addr.taxId || '',
    address1: addr.address1 || '',
    address2: addr.address2 || '',
    city: addr.city || '',
    province: addr.province || '',
    country: addr.country || 'HU',
    zip: addr.zip || '',
    phone: addr.phone || '',
  }
}

export function AddressBookSection({ user }: { user: AuthUser }) {
  const { t } = useTranslation('layout')
  const {
    addresses,
    syncing,
    error,
    saveAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
  } = useAddressesStore()

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<AddressFormState>(() => emptyForm('SHIPPING', user))
  const [validationError, setValidationError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const shippingAddresses = useMemo(
    () => filterAddressesByKind(addresses, 'SHIPPING'),
    [addresses],
  )
  const billingAddresses = useMemo(
    () => filterAddressesByKind(addresses, 'BILLING'),
    [addresses],
  )

  const openAddForm = (type: SavedAddressType) => {
    const existingForType = type === 'BILLING' ? billingAddresses : shippingAddresses
    setEditingId(null)
    setForm({
      ...emptyForm(type, user),
      isDefault: existingForType.length === 0,
    })
    setValidationError(null)
    setFormOpen(true)
  }

  const openEditForm = (addr: SavedAddress) => {
    setEditingId(addr.id)
    setForm(fromSavedAddress(addr))
    setValidationError(null)
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingId(null)
    setValidationError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.address1.trim() ||
      !form.city.trim() ||
      !form.zip.trim() ||
      !form.country.trim()
    ) {
      setValidationError(
        t('accountAddresses.validationRequired', {
          defaultValue: 'Please fill in all required address fields.',
        }),
      )
      return
    }

    setValidationError(null)
    setSubmitting(true)

    const payload: SavedAddressInput = {
      type: form.type,
      isDefault: form.isDefault,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      company: form.company.trim() || undefined,
      taxId: form.taxId.trim() || undefined,
      address1: form.address1.trim(),
      address2: form.address2.trim() || undefined,
      city: form.city.trim(),
      province: form.province.trim() || undefined,
      country: form.country.trim().toUpperCase(),
      zip: form.zip.trim(),
      phone: form.phone.trim() || undefined,
    }

    try {
      const ok = editingId
        ? await updateAddress(editingId, payload, true)
        : await saveAddress(payload, true)
      if (ok) {
        closeForm()
      }
    } finally {
      setSubmitting(false)
    }
  }

  const renderAddressCard = (addr: SavedAddress) => (
    <li
      key={addr.id}
      className="flex flex-col justify-between gap-3 border border-border bg-background p-4 rounded-none"
    >
      <div className="space-y-1 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-foreground">
            {addr.firstName} {addr.lastName}
          </p>
          {addr.isDefault && (
            <Badge className="rounded-none text-[11px] bg-primary text-primary-foreground">
              {t('accountAddresses.defaultBadge', { defaultValue: 'Default' })}
            </Badge>
          )}
          {addr.type === 'BOTH' && (
            <Badge variant="outline" className="rounded-none text-[11px]">
              {t('accountAddresses.bothBadge', { defaultValue: 'Shipping & Billing' })}
            </Badge>
          )}
        </div>

        {(addr.company || addr.taxId) && (
          <p className="text-xs font-medium text-foreground">
            {[addr.company, addr.taxId ? `${t('accountAddresses.taxIdShort', { defaultValue: 'VAT' })}: ${addr.taxId}` : null]
              .filter(Boolean)
              .join(' • ')}
          </p>
        )}

        <p className="text-muted-foreground">
          {addr.address1}
          {addr.address2 ? `, ${addr.address2}` : ''}
        </p>
        <p className="text-muted-foreground">
          {[addr.zip, addr.city, addr.province].filter(Boolean).join(', ')} &middot; {addr.country}
        </p>
        {addr.phone && <p className="text-xs text-muted-foreground">{addr.phone}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
        {!addr.isDefault && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            disabled={syncing}
            onClick={() => void setDefaultAddress(addr.id, true)}
          >
            <Star className="mr-1 h-3.5 w-3.5" />
            {t('accountAddresses.setDefault', { defaultValue: 'Set default' })}
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 px-2 text-xs"
          disabled={syncing}
          onClick={() => openEditForm(addr)}
        >
          <Pencil className="mr-1 h-3.5 w-3.5" />
          {t('accountAddresses.edit', { defaultValue: 'Edit' })}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive"
          disabled={syncing}
          onClick={() => void deleteAddress(addr.id, true)}
        >
          <Trash2 className="mr-1 h-3.5 w-3.5" />
          {t('accountAddresses.delete', { defaultValue: 'Delete' })}
        </Button>
      </div>
    </li>
  )

  const showBillingFields = form.type === 'BILLING' || form.type === 'BOTH'

  return (
    <Card id="addresses" className="mt-6 scroll-mt-24">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <h2 className="text-lg font-semibold">
          <FancyTitle
            label={t('accountAddresses.title', { defaultValue: 'Shipping & Billing Addresses' })}
          />
        </h2>
        {syncing && (
          <span className="inline-flex items-center text-xs text-muted-foreground">
            <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
            {t('accountAddresses.syncing', { defaultValue: 'Syncing...' })}
          </span>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        {error && <p className="text-xs text-destructive">{error}</p>}

        {/* Shipping Addresses */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              {t('accountAddresses.shippingHeading', { defaultValue: 'Shipping Addresses' })} (
              {shippingAddresses.length})
            </h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openAddForm('SHIPPING')}
              className="h-8 text-xs"
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              {t('accountAddresses.addShipping', { defaultValue: 'Add shipping address' })}
            </Button>
          </div>

          {shippingAddresses.length === 0 ? (
            <p className="border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
              {t('accountAddresses.emptyShipping', {
                defaultValue:
                  'No shipping addresses saved yet. Add one here or during checkout for faster delivery.',
              })}
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {shippingAddresses.map(renderAddressCard)}
            </ul>
          )}
        </div>

        {/* Billing Addresses */}
        <div className="space-y-3 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t('accountAddresses.billingHeading', { defaultValue: 'Billing Addresses' })} (
              {billingAddresses.length})
            </h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openAddForm('BILLING')}
              className="h-8 text-xs"
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              {t('accountAddresses.addBilling', { defaultValue: 'Add billing address' })}
            </Button>
          </div>

          {billingAddresses.length === 0 ? (
            <p className="border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
              {t('accountAddresses.emptyBilling', {
                defaultValue:
                  'No billing addresses saved yet. Save your personal or company invoicing details here.',
              })}
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {billingAddresses.map(renderAddressCard)}
            </ul>
          )}
        </div>

        {/* Inline Add / Edit Form */}
        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="space-y-4 border border-border bg-muted/30 p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                {editingId
                  ? t('accountAddresses.editTitle', { defaultValue: 'Edit address' })
                  : t('accountAddresses.newTitle', { defaultValue: 'New address' })}
              </h4>
              <div className="flex items-center gap-1">
                {(['SHIPPING', 'BILLING', 'BOTH'] as SavedAddressType[]).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, type: kind }))}
                    className={`px-2.5 py-1 text-xs font-medium border transition-colors ${
                      form.type === kind
                        ? 'border-cta bg-cta text-cta-foreground'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {kind === 'SHIPPING'
                      ? t('accountAddresses.typeShipping', { defaultValue: 'Shipping' })
                      : kind === 'BILLING'
                        ? t('accountAddresses.typeBilling', { defaultValue: 'Billing' })
                        : t('accountAddresses.typeBoth', { defaultValue: 'Both' })}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="addr-firstName">
                  {t('accountAddresses.firstName', { defaultValue: 'First name' })} *
                </Label>
                <Input
                  id="addr-firstName"
                  value={form.firstName}
                  onChange={(e) => setForm((prev) => ({ ...prev, firstName: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="addr-lastName">
                  {t('accountAddresses.lastName', { defaultValue: 'Last name' })} *
                </Label>
                <Input
                  id="addr-lastName"
                  value={form.lastName}
                  onChange={(e) => setForm((prev) => ({ ...prev, lastName: e.target.value }))}
                  required
                />
              </div>
            </div>

            {showBillingFields && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="addr-company">
                    {t('accountAddresses.company', { defaultValue: 'Company name (optional)' })}
                  </Label>
                  <Input
                    id="addr-company"
                    value={form.company}
                    onChange={(e) => setForm((prev) => ({ ...prev, company: e.target.value }))}
                    placeholder="Acme Kft."
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="addr-taxId">
                    {t('accountAddresses.taxId', { defaultValue: 'Tax number / VAT ID (optional)' })}
                  </Label>
                  <Input
                    id="addr-taxId"
                    value={form.taxId}
                    onChange={(e) => setForm((prev) => ({ ...prev, taxId: e.target.value }))}
                    placeholder="12345678-2-42"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="addr-address1">
                {t('accountAddresses.address1', { defaultValue: 'Street address' })} *
              </Label>
              <Input
                id="addr-address1"
                value={form.address1}
                onChange={(e) => setForm((prev) => ({ ...prev, address1: e.target.value }))}
                placeholder="Andrássy út 1."
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="addr-address2">
                {t('accountAddresses.address2', {
                  defaultValue: 'Apartment, floor, door (optional)',
                })}
              </Label>
              <Input
                id="addr-address2"
                value={form.address2}
                onChange={(e) => setForm((prev) => ({ ...prev, address2: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="addr-zip">
                  {t('accountAddresses.zip', { defaultValue: 'ZIP / Postal code' })} *
                </Label>
                <Input
                  id="addr-zip"
                  value={form.zip}
                  onChange={(e) => setForm((prev) => ({ ...prev, zip: e.target.value }))}
                  placeholder="1061"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="addr-city">
                  {t('accountAddresses.city', { defaultValue: 'City' })} *
                </Label>
                <Input
                  id="addr-city"
                  value={form.city}
                  onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                  placeholder="Budapest"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="addr-province">
                  {t('accountAddresses.province', { defaultValue: 'County / State' })}
                </Label>
                <Input
                  id="addr-province"
                  value={form.province}
                  onChange={(e) => setForm((prev) => ({ ...prev, province: e.target.value }))}
                  placeholder="Pest"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="addr-country">
                  {t('accountAddresses.country', { defaultValue: 'Country code' })} *
                </Label>
                <Input
                  id="addr-country"
                  value={form.country}
                  onChange={(e) => setForm((prev) => ({ ...prev, country: e.target.value }))}
                  placeholder="HU"
                  maxLength={2}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="addr-phone">
                  {t('accountAddresses.phone', { defaultValue: 'Phone (optional)' })}
                </Label>
                <Input
                  id="addr-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="+36 30 123 4567"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
              <Checkbox
                checked={form.isDefault}
                onCheckedChange={(checked) =>
                  setForm((prev) => ({ ...prev, isDefault: checked === true }))
                }
              />
              <span className="text-sm text-foreground">
                {t('accountAddresses.setAsDefault', { defaultValue: 'Set as default address' })}
              </span>
            </label>

            {validationError && <p className="text-xs text-destructive">{validationError}</p>}

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    {t('accountAddresses.saving', { defaultValue: 'Saving...' })}
                  </>
                ) : (
                  <>
                    <Check className="mr-1.5 h-3.5 w-3.5" />
                    {t('accountAddresses.save', { defaultValue: 'Save address' })}
                  </>
                )}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={closeForm}>
                {t('accountAddresses.cancel', { defaultValue: 'Cancel' })}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
