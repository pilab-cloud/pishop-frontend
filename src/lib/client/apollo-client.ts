import { ApolloClient, InMemoryCache, HttpLink, from } from '@apollo/client'
import { onError } from '@apollo/client/link/error'
import { setContext } from '@apollo/client/link/context'

import { storeHeaders } from './store-header'

const SERVER_GRAPHQL_URL =
  process.env.GRAPHQL_UPSTREAM_URL ||
  process.env.NEXT_PUBLIC_GRAPHQL_URL ||
  'http://localhost:8091/storefront.graphql'

// In the browser all GraphQL traffic goes through the same-origin proxy so the
// httpOnly session token can be attached server-side (see
// app/(frontend)/api/storefront/graphql/route.ts).
const GRAPHQL_URL =
  typeof window === 'undefined' ? SERVER_GRAPHQL_URL : '/api/storefront/graphql'

let apolloClient: ApolloClient

function createApolloClient() {
  const httpLink = new HttpLink({
    uri: GRAPHQL_URL,
    credentials: 'same-origin',
  })

  const errorLink = onError((error: any) => {
    const { graphQLErrors, networkError } = error
    if (graphQLErrors) {
      graphQLErrors.forEach(({ message, locations, path }: any) =>
        console.error(`[GraphQL error]: Message: ${message}, Location: ${locations}, Path: ${path}`)
      )
    }

    if (networkError) {
      console.error(`[Network error]: ${networkError}`)
    }
  })

  const authLink = setContext((_, { headers }) => {
    // Add any auth headers here if needed
    return {
      headers: {
        ...headers,
        // Direct server-side calls pick the tenant here; browser calls go through
        // the proxy, which sets it authoritatively (and `process.env` is empty there).
        ...(typeof window === 'undefined' ? storeHeaders() : {}),
        // Add authorization header if user is authenticated
        // 'authorization': token ? `Bearer ${token}` : '',
      }
    }
  })

  return new ApolloClient({
    ssrMode: typeof window === 'undefined',
    link: from([errorLink, authLink, httpLink]),
    cache: new InMemoryCache({
      typePolicies: {
        Product: {
          fields: {
            images: {
              merge(_existing, incoming) {
                return incoming;
              },
            },
            inventory: {
              merge(existing, incoming) {
                return { ...existing, ...incoming };
              },
            },
          },
        },
        Cart: {
          fields: {
            totals: {
              merge(existing, incoming) {
                return { ...existing, ...incoming };
              },
            },
          },
        },
        CartItem: {
          fields: {
            product: {
              merge(existing, incoming) {
                return { ...existing, ...incoming };
              },
            },
          },
        },
        CheckoutSession: {
          fields: {
            cart: {
              merge(existing, incoming) {
                return { ...existing, ...incoming };
              },
            },
          },
        },
      },
    }),
    defaultOptions: {
      query: {
        fetchPolicy: 'no-cache',
        errorPolicy: 'all',
      },
      mutate: {
        errorPolicy: 'all',
      },
    },
  })
}

export function getApolloClient() {
  // Create a new client for server-side rendering
  if (typeof window === 'undefined') {
    return createApolloClient()
  }

  // Reuse client on the client-side
  if (!apolloClient) {
    apolloClient = createApolloClient()
  }

  return apolloClient
}

// For server-side rendering with Next.js
export function initializeApollo(initialState = null) {
  const client = getApolloClient()

  // If your page has Next.js data fetching methods that use Apollo Client,
  // the initial state gets hydrated here
  if (initialState) {
    client.cache.restore(initialState)
  }

  return client
}
