import { getSiteBaseUrl, storeConfig } from '@/config/store.config'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const payTo = process.env.X402_PAY_TO_ADDRESS?.trim()
  const network = process.env.X402_NETWORK?.trim() || 'eip155:84532'
  const asset = process.env.X402_ASSET?.trim() || '0x036CbD53842c5426634e7929541eC2318f3dCF7e'
  const facilitator = process.env.X402_FACILITATOR_URL?.trim() || 'https://x402.org/facilitator'
  const baseUrl = getSiteBaseUrl()

  if (!payTo) {
    return Response.json(
      {
        error: 'x402_not_configured',
        message:
          'Set X402_PAY_TO_ADDRESS (and optionally X402_NETWORK, X402_ASSET, X402_FACILITATOR_URL) to enable x402 v2 paid catalog exports.',
        protocol: 'x402',
        version: 2,
      },
      {
        status: 501,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
        },
      },
    )
  }

  const paymentHeader =
    request.headers.get('payment-signature') || request.headers.get('x-payment')

  if (!paymentHeader) {
    const requirement = {
      x402Version: 2,
      resource: {
        url: `${baseUrl}/api/x402/catalog-export`,
        description: `${storeConfig.name} structured catalog export snapshot`,
        mimeType: 'application/json',
      },
      accepts: [
        {
          scheme: 'exact',
          network,
          amount: '10000',
          asset,
          payTo,
          maxTimeoutSeconds: 300,
          extra: {
            facilitator,
            name: 'USDC',
            version: '2',
          },
        },
      ],
    }

    const encoded = Buffer.from(JSON.stringify(requirement), 'utf8').toString('base64')

    return new Response(
      JSON.stringify({
        error: 'payment_required',
        message: 'Payment required via x402 v2. See PAYMENT-REQUIRED header.',
      }),
      {
        status: 402,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'PAYMENT-REQUIRED': encoded,
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Expose-Headers': 'PAYMENT-REQUIRED',
        },
      },
    )
  }

  return Response.json(
    {
      error: 'payment_verification_required',
      message: `Verify payment signature with facilitator at ${facilitator} before releasing catalog export.`,
    },
    {
      status: 402,
      headers: {
        'Access-Control-Allow-Origin': '*',
      },
    },
  )
}
