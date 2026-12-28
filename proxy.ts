import { NextRequest, NextResponse } from 'next/server'
import { validateIndexNowKey } from '@/lib/indexnow'

const SKIP_PREFIXES = [
  '/admin',
  '/api',
  '/next',
  '/_next',
  '/.well-known',
  '/mcp',
  '/login',
  '/signup',
  '/account',
  '/cart',
  '/checkout',
  '/order-confirmation',
  '/order-tracking',
  '/wishlist',
]

const AGENT_DISCOVERY_LINK_HEADER = [
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</.well-known/ai-catalog.json>; rel="ai-catalog"',
  '</.well-known/acp.json>; rel="acp-discovery"; type="application/json"',
  '</.well-known/ucp>; rel="ucp-profile"; type="application/json"',
  '</openapi.json>; rel="service-desc"; type="application/openapi+json"',
  '</docs>; rel="service-doc"',
  '</llms.txt>; rel="describedby"; type="text/markdown"',
  '</sitemap.xml>; rel="sitemap"; type="application/xml"',
].join(', ')

function prefersMarkdown(acceptHeader: string | null): boolean {
  if (!acceptHeader) return false
  let markdownQ = 0
  let htmlQ = 0
  let hasMarkdown = false

  for (const part of acceptHeader.split(',')) {
    const tokens = part.trim().split(';').map((t) => t.trim())
    const mediaType = tokens[0]?.toLowerCase()
    if (!mediaType) continue
    let q = 1
    for (const param of tokens.slice(1)) {
      const [k, v] = param.split('=').map((s) => s.trim())
      if (k?.toLowerCase() === 'q' && v !== undefined) {
        const parsed = Number.parseFloat(v)
        if (Number.isFinite(parsed)) q = parsed
      }
    }
    if (mediaType === 'text/markdown') {
      hasMarkdown = true
      if (q > markdownQ) markdownQ = q
    } else if (mediaType === 'text/html') {
      if (q > htmlQ) htmlQ = q
    }
  }

  return hasMarkdown && markdownQ > 0 && markdownQ >= htmlQ
}

function appendVary(headers: Headers, value: string): void {
  const existing = headers.get('Vary')
  if (!existing) {
    headers.set('Vary', value)
    return
  }
  const values = existing.split(',').map((v) => v.trim().toLowerCase())
  if (!values.includes(value.toLowerCase())) {
    headers.set('Vary', `${existing}, ${value}`)
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (request.method === 'GET' || request.method === 'HEAD') {
    const indexNowKey = validateIndexNowKey(process.env.INDEXNOW_KEY)
    if (indexNowKey && pathname === `/${indexNowKey}.txt`) {
      const keyUrl = request.nextUrl.clone()
      keyUrl.pathname = '/api/indexnow-key'
      keyUrl.search = ''
      return NextResponse.rewrite(keyUrl)
    }
  }

  if (
    (request.method !== 'GET' && request.method !== 'HEAD') ||
    SKIP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)) ||
    /\.[a-z0-9]+$/i.test(pathname)
  ) {
    return NextResponse.next()
  }

  if (prefersMarkdown(request.headers.get('accept'))) {
    const mdUrl = request.nextUrl.clone()
    const originalSearch = request.nextUrl.search
    mdUrl.pathname = '/api/agent-markdown'
    mdUrl.search = ''
    mdUrl.searchParams.set('path', pathname)
    if (originalSearch) {
      for (const [k, v] of request.nextUrl.searchParams.entries()) {
        if (k !== 'path') mdUrl.searchParams.set(k, v)
      }
    }
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-agent-markdown-path', pathname)
    const mdResponse = NextResponse.rewrite(mdUrl, {
      request: { headers: requestHeaders },
    })
    mdResponse.headers.set('Link', AGENT_DISCOVERY_LINK_HEADER)
    appendVary(mdResponse.headers, 'Accept')
    return mdResponse
  }

  const response = NextResponse.next()
  response.headers.set('Link', AGENT_DISCOVERY_LINK_HEADER)
  appendVary(response.headers, 'Accept')
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
