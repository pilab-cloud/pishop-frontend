'use client'

import { useProduct, useUpdateURL } from '@/components/product/product-context'
import { VariantSelector as Headless } from '@pishop/headless/variant-selector'
import { ProductOption, ProductVariant } from '@/lib/client'

/** Default-theme skin over the headless VariantSelector primitive. */
export function VariantSelector({
  options,
  variants,
}: {
  options: ProductOption[]
  variants: ProductVariant[]
}) {
  const { state, updateOption } = useProduct()
  const updateURL = useUpdateURL()

  if (variants.length <= 1) return null

  return (
    <Headless.Root
      options={options}
      variants={variants}
      selection={state}
      onSelect={(name, value) => updateURL(updateOption(name, value))}
    >
      <Headless.Groups>
        {({ name, values }) => (
          <div className="mb-8">
            <p className="mb-4 text-sm uppercase tracking-wide">{name}</p>
            <Headless.Group className="flex flex-wrap gap-3">
              {values.map((value) => (
                <Headless.Option
                  key={value}
                  value={value}
                  title={`${name} ${value}`}
                  className="flex min-w-[48px] items-center justify-center rounded-full border bg-muted px-2 py-1 text-sm ring-1 ring-transparent transition duration-300 ease-in-out dark:border-dana-gray dark:bg-dana-dark data-[state=available]:hover:ring-foreground data-[state=selected]:cursor-default data-[state=selected]:ring-2 data-[state=selected]:ring-foreground data-[state=unavailable]:relative data-[state=unavailable]:z-10 data-[state=unavailable]:cursor-not-allowed data-[state=unavailable]:overflow-hidden data-[state=unavailable]:text-muted-foreground data-[state=unavailable]:ring-border before:absolute before:inset-x-0 before:-z-10 before:hidden before:h-px before:-rotate-45 before:bg-border data-[state=unavailable]:before:block"
                >
                  {value}
                </Headless.Option>
              ))}
            </Headless.Group>
          </div>
        )}
      </Headless.Groups>
    </Headless.Root>
  )
}
