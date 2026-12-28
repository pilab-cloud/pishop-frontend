import { getSiteBaseUrl, storeConfig } from '@/config/store.config'
import { validateIndexNowKey } from '@/lib/indexnow'

export const dynamic = 'force-dynamic'

const PRIVATE_PATHS = [
  '/admin',
  '/api/',
  '/cart',
  '/checkout',
  '/account',
  '/login',
  '/signup',
  '/order-confirmation',
  '/order-tracking',
  '/wishlist',
  '/next/',
]

const SEARCH_ENGINE_CRAWLERS = ['Bingbot', 'BingPreview']

const AI_SEARCH_CRAWLERS = [
  'OAI-SearchBot',
  'Claude-SearchBot',
  'PerplexityBot',
  'Amzn-SearchBot',
  'DuckAssistBot',
  'Meta-WebIndexer',
  'ChatGPT-User',
  'Claude-User',
  'Perplexity-User',
]

const AI_TRAINING_CRAWLERS = [
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'Bytespider',
  'Amazonbot',
]

function buildDisallowLines(includeQueryParamDisallows = true): string[] {
  const paths = new Set<string>(PRIVATE_PATHS)
  if (includeQueryParamDisallows) {
    paths.add('/*?*sort=')
    paths.add('/*?*minPrice=')
    paths.add('/*?*maxPrice=')
  }
  return Array.from(paths).map((p) => `Disallow: ${p}`)
}

export async function GET() {
  const baseUrl = getSiteBaseUrl()
  const allowTraining = storeConfig.aiPolicy.allowTraining
  const trainSignal = allowTraining ? 'yes' : 'no'
  const trainUsage = allowTraining ? 'y' : 'n'
  const disallowLines = buildDisallowLines(true)
  const agentDisallowLines = buildDisallowLines(false)
  const indexNowKey = validateIndexNowKey(process.env.INDEXNOW_KEY)
  const verificationAllowLines = [
    'Allow: /BingSiteAuth.xml',
    ...(indexNowKey ? [`Allow: /${indexNowKey}.txt`] : []),
  ]
  const agentProtocolAllowLines = [
    'Allow: /.well-known/',
    'Allow: /api/acp',
    'Allow: /api/acp/',
    'Allow: /mcp',
    'Allow: /openapi.json',
    'Allow: /llms.txt',
    'Allow: /llms-full.txt',
  ]

  const lines: string[] = [
    `# robots.txt for ${storeConfig.name} (${baseUrl})`,
    '# RFC 9309 + Content Signals (https://contentsignals.org/) + IETF AIPREF Content-Usage',
    '',
    'User-agent: *',
    `Content-Signal: ai-train=${trainSignal}, search=yes, ai-input=yes`,
    `Content-Usage: train-ai=${trainUsage}, ai-use=y, search=y`,
    'Allow: /',
    ...verificationAllowLines,
    ...agentProtocolAllowLines,
    ...disallowLines,
    '',
    '# Search Engine Crawlers (explicitly allowed for Bing & IndexNow verification)',
  ]

  for (const bot of SEARCH_ENGINE_CRAWLERS) {
    lines.push(
      `User-agent: ${bot}`,
      'Allow: /',
      ...verificationAllowLines,
      ...agentProtocolAllowLines,
      ...disallowLines,
      '',
    )
  }

  lines.push('# AI Search & User-Triggered Retrieval Agents (allowed for live answers & shopping)')

  for (const bot of AI_SEARCH_CRAWLERS) {
    lines.push(
      `User-agent: ${bot}`,
      `Content-Signal: ai-train=${trainSignal}, search=yes, ai-input=yes`,
      `Content-Usage: train-ai=${trainUsage}, ai-use=y, search=y`,
      'Allow: /',
      ...agentProtocolAllowLines,
      ...agentDisallowLines,
      '',
    )
  }

  lines.push(
    allowTraining
      ? '# AI Model Training Crawlers (allowed by AI_ALLOW_TRAINING=true)'
      : '# AI Model Training Crawlers (blocked from training; search/answer bots remain allowed)',
  )

  for (const bot of AI_TRAINING_CRAWLERS) {
    if (allowTraining) {
      lines.push(
        `User-agent: ${bot}`,
        'Content-Signal: ai-train=yes, search=yes, ai-input=yes',
        'Content-Usage: train-ai=y, ai-use=y, search=y',
        'Allow: /',
        ...disallowLines,
        '',
      )
    } else {
      lines.push(
        `User-agent: ${bot}`,
        'Content-Signal: ai-train=no, search=no, ai-input=no',
        'Content-Usage: train-ai=n, ai-use=n, search=n',
        'Disallow: /',
        '',
      )
    }
  }

  lines.push(
    `Sitemap: ${baseUrl}/sitemap.xml`,
    `Agentmap: ${baseUrl}/.well-known/ai-catalog.json`,
    '',
  )

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  })
}
