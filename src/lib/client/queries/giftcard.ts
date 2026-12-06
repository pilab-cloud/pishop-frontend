import { gql } from '@apollo/client'

export const APPLY_GIFT_CARD = gql`
  mutation ApplyGiftCard($input: ApplyGiftCardInput!) {
    applyGiftCard(input: $input) {
      success
      cart {
        id
        totals {
          subtotal {
            amount
            currencyCode
          }
          tax {
            amount
            currencyCode
          }
          shipping {
            amount
            currencyCode
          }
          discount {
            amount
            currencyCode
          }
          total {
            amount
            currencyCode
          }
          itemCount
        }
        appliedCoupons {
          id
          couponCode
          discountId
          sourceType
          source
          isActive
          description
          discountAmount {
            amount
            currencyCode
          }
          includesFreeShipping
        }
        bookedGiftCards {
          code
          bookedAmount {
            amount
            currencyCode
          }
          availableBalance {
            amount
            currencyCode
          }
          freeShipping
          bookedAt
          bookingExpiresAt
        }
      }
      bookedGiftCard {
        code
        bookedAmount {
          amount
          currencyCode
        }
        availableBalance {
          amount
          currencyCode
        }
        freeShipping
        bookedAt
        bookingExpiresAt
      }
      errors {
        code
        message
        field
      }
    }
  }
`

export const REMOVE_GIFT_CARD = gql`
  mutation RemoveGiftCard($input: RemoveGiftCardInput!) {
    removeGiftCard(input: $input) {
      success
      cart {
        id
        totals {
          subtotal {
            amount
            currencyCode
          }
          tax {
            amount
            currencyCode
          }
          shipping {
            amount
            currencyCode
          }
          discount {
            amount
            currencyCode
          }
          total {
            amount
            currencyCode
          }
          itemCount
        }
        appliedCoupons {
          id
          couponCode
          discountId
          sourceType
          source
          isActive
          description
          discountAmount {
            amount
            currencyCode
          }
          includesFreeShipping
        }
        bookedGiftCards {
          code
          bookedAmount {
            amount
            currencyCode
          }
          availableBalance {
            amount
            currencyCode
          }
          freeShipping
          bookedAt
          bookingExpiresAt
        }
      }
      errors {
        code
        message
        field
      }
    }
  }
`
