import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import client from '@/lib/client/PiShopClient'

const schema = z.object({
  orderNumber: z.string().trim().min(1),
  email: z.string().trim().email(),
})

/**
 * Server-side order lookup.
 *
 * The email is verified here, before anything leaves the server. This prevents
 * the order (and the customer's PII in it) from being exposed to anyone who only
 * knows an order number, which is what happened when the comparison ran in the
 * browser after fetching the full order.
 */
export async function POST(req: NextRequest): Promise<Response> {
  let parsed: z.infer<typeof schema>
  try {
    parsed = schema.parse(await req.json())
  } catch {
    return NextResponse.json(
      { error: 'A valid order number and email address are required.' },
      { status: 400 },
    )
  }

  try {
    const order = await client.getOrderByNumber(parsed.orderNumber)

    if (!order || order.customerEmail.trim().toLowerCase() !== parsed.email.toLowerCase()) {
      return NextResponse.json({ error: 'No order found matching that order number and email.' }, { status: 404 })
    }

    // Keep the success response free of fields the customer does not need.
    const { customerEmail: _customerEmail, ...safeOrder } = order

    return NextResponse.json({ order: safeOrder })
  } catch (error) {
    console.error('Order lookup failed:', error)
    // Do not distinguish "not found" from "wrong email" to avoid enumeration.
    return NextResponse.json({ error: 'No order found matching that order number and email.' }, { status: 404 })
  }
}
