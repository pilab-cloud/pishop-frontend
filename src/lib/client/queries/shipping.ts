import { gql } from '@apollo/client'

export const GET_MY_PICKUP_POINTS = gql`
  query GetMyPickupPoints {
    myPickupPoints {
      favorites {
        provider
        operatorId
        placeId
        name
        address
        city
        zip
        street
        variant
        lat
        lng
        isOutdoor
        label
        lastUsedAt
        savedAt
      }
      lastUsed {
        provider
        operatorId
        placeId
        name
        address
        city
        zip
        street
        variant
        lat
        lng
        isOutdoor
        label
        lastUsedAt
        savedAt
      }
    }
  }
`

export const SAVE_FAVORITE_PICKUP_POINT = gql`
  mutation SaveFavoritePickupPoint($input: SavedPickupPointInput!) {
    saveFavoritePickupPoint(input: $input) {
      success
      profile {
        favorites {
          provider
          operatorId
          placeId
          name
          address
          city
          zip
          street
          variant
          lat
          lng
          isOutdoor
          label
          lastUsedAt
          savedAt
        }
        lastUsed {
          provider
          operatorId
          placeId
          name
          address
          city
          zip
          street
          variant
          lat
          lng
          isOutdoor
          label
          lastUsedAt
          savedAt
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

export const REMOVE_FAVORITE_PICKUP_POINT = gql`
  mutation RemoveFavoritePickupPoint($provider: String!, $operatorId: String!) {
    removeFavoritePickupPoint(provider: $provider, operatorId: $operatorId) {
      success
      profile {
        favorites {
          provider
          operatorId
          placeId
          name
          address
          city
          zip
          street
          variant
          lat
          lng
          isOutdoor
          label
          lastUsedAt
          savedAt
        }
        lastUsed {
          provider
          operatorId
          placeId
          name
          address
          city
          zip
          street
          variant
          lat
          lng
          isOutdoor
          label
          lastUsedAt
          savedAt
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

export const RECORD_LAST_USED_PICKUP_POINT = gql`
  mutation RecordLastUsedPickupPoint($input: SavedPickupPointInput!) {
    recordLastUsedPickupPoint(input: $input) {
      success
      profile {
        favorites {
          provider
          operatorId
          placeId
          name
          address
          city
          zip
          street
          variant
          lat
          lng
          isOutdoor
          label
          lastUsedAt
          savedAt
        }
        lastUsed {
          provider
          operatorId
          placeId
          name
          address
          city
          zip
          street
          variant
          lat
          lng
          isOutdoor
          label
          lastUsedAt
          savedAt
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
