import { getSiteBaseUrl, getSiteFqdn, storeConfig } from '@/config/store.config'
import { AGENT_SKILLS } from '@/lib/agent-readiness/skills'

export function buildAiCatalogDocument() {
  const baseUrl = getSiteBaseUrl()
  const fqdn = getSiteFqdn()

  return {
    specVersion: '0.9',
    host: {
      displayName: storeConfig.name,
      identifier: fqdn,
      documentationUrl: `${baseUrl}/llms-full.txt`,
    },
    entries: [
      {
        identifier: `urn:air:${fqdn}:storefront:mcp`,
        displayName: `${storeConfig.name} Storefront MCP Server`,
        type: 'application/mcp-server-card+json',
        url: `${baseUrl}/mcp/server-card`,
        description: `MCP server for searching products, checking stock, managing shopping carts, and initiating ACP/UCP checkout at ${storeConfig.name}.`,
        capabilities: [
          'search_products',
          'get_product',
          'list_collections',
          'get_store_info',
          'create_cart',
          'get_cart',
          'add_to_cart',
          'update_cart_item',
          'remove_from_cart',
          'create_checkout_session',
          'get_checkout_session',
          'update_checkout_session',
          'complete_checkout_session',
        ],
        representativeQueries: [
          `search products on ${storeConfig.name}`,
          'check product price and stock availability',
          'add a product to cart and start checkout',
        ],
      },
      {
        identifier: `urn:air:${fqdn}:storefront:acp`,
        displayName: `${storeConfig.name} ACP Commerce Discovery`,
        type: 'application/json',
        url: `${baseUrl}/.well-known/acp.json`,
        description: `Agentic Commerce Protocol (ACP) discovery document for carts, checkout sessions, and orders at ${storeConfig.name}.`,
        capabilities: ['catalog', 'carts', 'checkout', 'orders'],
        representativeQueries: [
          'create a cart via ACP',
          'create a checkout session via ACP',
        ],
      },
      {
        identifier: `urn:air:${fqdn}:storefront:ucp`,
        displayName: `${storeConfig.name} UCP Business Profile`,
        type: 'application/json',
        url: `${baseUrl}/.well-known/ucp`,
        description: `Universal Commerce Protocol (UCP) shopping profile with REST and MCP bindings for ${storeConfig.name}.`,
        capabilities: ['dev.ucp.shopping.catalog', 'dev.ucp.shopping.cart', 'dev.ucp.shopping.checkout'],
        representativeQueries: [
          'discover UCP shopping services and checkout endpoints',
        ],
      },
      {
        identifier: `urn:air:${fqdn}:storefront:openapi`,
        displayName: `${storeConfig.name} OpenAPI Specification`,
        type: 'application/openapi+json',
        url: `${baseUrl}/openapi.json`,
        description: `OpenAPI 3.1 contract with MPP payment discovery metadata for ${storeConfig.name}.`,
        representativeQueries: [
          'get the API schema for checkout and catalog search',
          'inspect machine payment protocol offers',
          'check storefront health endpoint specification',
        ],
      },
      ...AGENT_SKILLS.map((skill) => ({
        identifier: `urn:air:${fqdn}:${skill.name}:skill`,
        displayName: skill.name,
        type: 'application/agent-skills+md',
        url: `${baseUrl}/.well-known/agent-skills/${skill.name}/SKILL.md`,
        description: skill.description,
        representativeQueries: skill.representativeQueries,
      })),
    ],
  }
}
