import { getSiteBaseUrl } from '@/config/store.config'
import { AGENT_CORS_HEADERS } from '@/lib/agent-readiness/commerce'
import { client } from '@/lib/client'

export const dynamic = 'force-dynamic'

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: AGENT_CORS_HEADERS })
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params
  const baseUrl = getSiteBaseUrl()
  try {
    const order = /^ORD-/i.test(id)
      ? await client.getOrderByNumber(id)
      : await client.getOrder(id)
    if (!order) {
      return Response.json(
        { error: { code: 'order_not_found', message: `Order not found: ${id}` } },
        { status: 404, headers: AGENT_CORS_HEADERS },
      )
    }

    return Response.json(
      {
        id: order.id,
        order_number: order.orderNumber,
        status: order.status,
        payment_status: order.payment?.status ?? null,
        tracking_number: order.tracking?.trackingNumber ?? order.shipping?.trackingNumber ?? null,
        totals: order.totals,
        items: (order.items ?? []).map((item) => ({
          id: item.id,
          product_id: item.productId,
          sku: item.variant?.sku || item.product?.sku || null,
          name: item.product?.name || item.variant?.name || item.productId,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          total_price: item.totalPrice,
        })),
        permalink_url: `${baseUrl}/order-confirmation?orderId=${encodeURIComponent(order.id)}`,
        created_at: order.createdAt,
        updated_at: order.updatedAt,
      },
      { status: 200, headers: AGENT_CORS_HEADERS },
    )
  } catch {
    return Response.json(
      { error: { code: 'order_not_found', message: `Order not found: ${id}` } },
      { status: 404, headers: AGENT_CORS_HEADERS },
    )
  }
}
