import { NextRequest, NextResponse } from 'next/server'

import { ACCESS_TOKEN_COOKIE } from '../../auth/cookies'

const UPSTREAM_URL =
  process.env.GRAPHQL_UPSTREAM_URL ||
  process.env.NEXT_PUBLIC_GRAPHQL_URL ||
  'http://localhost:8091/storefront.graphql'

/**
 * Same-origin GraphQL proxy for the storefront.
 *
 * The browser never talks to the Go gateway directly: requests go through this
 * route, which attaches the httpOnly access token as a Bearer header. This keeps
 * the token out of JavaScript reach, removes CORS concerns and hides the API
 * host from the client bundle.
 */
export async function POST(req: NextRequest): Promise<Response> {
  const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value
  const body = await req.text()

  let upstream: Response
  try {
    upstream = await fetch(UPSTREAM_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
      },
      body,
      cache: 'no-store',
    })
  } catch (error) {
    console.error('Storefront GraphQL upstream unreachable:', error)
    return NextResponse.json(
      {
        errors: [
          {
            message: 'The storefront API is currently unavailable. Please try again shortly.',
            extensions: { code: 'UPSTREAM_UNAVAILABLE' },
          },
        ],
      },
      { status: 502 },
    )
  }

  const text = await upstream.text()

  return new NextResponse(text, {
    status: upstream.status,
    headers: {
      'content-type': upstream.headers.get('content-type') || 'application/json',
    },
  })
}
