import { gql } from '@apollo/client'

const SAVED_ADDRESS_FIELDS = `
  id
  type
  isDefault
  firstName
  lastName
  company
  taxId
  address1
  address2
  city
  province
  country
  zip
  phone
  createdAt
  updatedAt
`

export const GET_MY_ADDRESSES = gql`
  query GetMyAddresses($type: SavedAddressType) {
    myAddresses(type: $type) {
      ${SAVED_ADDRESS_FIELDS}
    }
  }
`

export const SAVE_MY_ADDRESS = gql`
  mutation SaveMyAddress($input: SavedAddressInput!) {
    saveMyAddress(input: $input) {
      success
      address {
        ${SAVED_ADDRESS_FIELDS}
      }
      addresses {
        ${SAVED_ADDRESS_FIELDS}
      }
      errors {
        code
        message
        field
      }
    }
  }
`

export const UPDATE_MY_ADDRESS = gql`
  mutation UpdateMyAddress($id: ID!, $input: SavedAddressInput!) {
    updateMyAddress(id: $id, input: $input) {
      success
      address {
        ${SAVED_ADDRESS_FIELDS}
      }
      addresses {
        ${SAVED_ADDRESS_FIELDS}
      }
      errors {
        code
        message
        field
      }
    }
  }
`

export const DELETE_MY_ADDRESS = gql`
  mutation DeleteMyAddress($id: ID!) {
    deleteMyAddress(id: $id) {
      success
      addresses {
        ${SAVED_ADDRESS_FIELDS}
      }
      errors {
        code
        message
        field
      }
    }
  }
`

export const SET_DEFAULT_MY_ADDRESS = gql`
  mutation SetDefaultMyAddress($id: ID!) {
    setDefaultMyAddress(id: $id) {
      success
      address {
        ${SAVED_ADDRESS_FIELDS}
      }
      addresses {
        ${SAVED_ADDRESS_FIELDS}
      }
      errors {
        code
        message
        field
      }
    }
  }
`
